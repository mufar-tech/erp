const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Company = require('../models/Company');
const AuditLog = require('../models/AuditLog');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

const generateTokens = (userId, companyId, role) => {
  const accessToken = jwt.sign(
    { id: userId, companyId, role },
    env.jwtSecret,
    { expiresIn: env.jwtExpire }
  );
  const refreshToken = jwt.sign(
    { id: userId, companyId },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpire }
  );
  return { accessToken, refreshToken };
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, companyName } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) throw new AppError('Email already registered', 409);

    const company = await Company.create({
      name: companyName || 'My Company',
      email,
    });

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: 'admin',
      companyId: company._id,
    });

    const tokens = generateTokens(user._id, company._id, user.role);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
        company: { id: company._id, name: company.name },
        ...tokens,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password').populate('companyId', 'name isActive subscription');
    if (!user) throw new AppError('Invalid email or password', 401);

    if (!user.isActive) throw new AppError('Account is deactivated. Contact admin.', 403);

    if (!user.companyId.isActive) throw new AppError('Company account is inactive.', 403);

    const isMatch = await user.comparePassword(password);
    if (!isMatch) throw new AppError('Invalid email or password', 401);

    const tokens = generateTokens(user._id, user.companyId._id, user.role);
    user.refreshToken = tokens.refreshToken;
    user.lastLogin = new Date();
    await user.save();

    await AuditLog.create({
      companyId: user.companyId._id,
      userId: user._id,
      userName: user.name,
      action: 'User Login',
      resource: 'auth',
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatar: user.avatar,
          permissions: user.permissions,
        },
        company: {
          id: user.companyId._id,
          name: user.companyId.name,
          logo: user.companyId.logo,
          gstin: user.companyId.gstin,
          address: user.companyId.address,
          currency: user.companyId.currency,
        },
        ...tokens,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError('Refresh token required', 400);

    const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret);
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken) {
      throw new AppError('Invalid refresh token', 401);
    }

    const tokens = generateTokens(user._id, user.companyId, user.role);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    res.json({ success: true, data: tokens });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Refresh token expired. Please login again.' });
    }
    next(error);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+refreshToken');
    if (user) {
      user.refreshToken = null;
      await user.save();
    }

    await AuditLog.create({
      companyId: req.companyId,
      userId: req.user._id,
      userName: req.user.name,
      action: 'User Logout',
      resource: 'auth',
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
    });

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('companyId');
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'avatar'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) throw new AppError('Current password is incorrect', 400);

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};
