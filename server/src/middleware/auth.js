const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.jwtSecret);

    const user = await User.findById(decoded.id).populate('companyId', 'name isActive subscription');
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid token or user deactivated.' });
    }

    if (!user.companyId.isActive || user.companyId.subscription.status === 'expired') {
      return res.status(403).json({ success: false, message: 'Company account is inactive or subscription expired.' });
    }

    req.user = user;
    req.companyId = user.companyId._id;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired.', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Insufficient permissions.' });
    }
    next();
  };
};

const hasPermission = (module, action) => {
  return (req, res, next) => {
    if (req.user.role === 'super_admin') return next();

    const permission = req.user.permissions.find(p => p.module === module);
    if (!permission || !permission.actions.includes(action)) {
      return res.status(403).json({ success: false, message: `No ${action} permission for ${module}.` });
    }
    next();
  };
};

module.exports = { authenticate, authorize, hasPermission };
