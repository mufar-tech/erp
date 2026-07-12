const AuditLog = require('../models/AuditLog');

const SENSITIVE_FIELDS = ['password', 'currentPassword', 'newPassword', 'refreshToken', 'token', 'secret', 'apiKey', 'authorization'];

function stripSensitive(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripSensitive);
  const sanitized = {};
  for (const [key, val] of Object.entries(obj)) {
    if (SENSITIVE_FIELDS.includes(key.toLowerCase())) {
      sanitized[key] = '***REDACTED***';
    } else if (typeof val === 'object' && val !== null) {
      sanitized[key] = stripSensitive(val);
    } else {
      sanitized[key] = val;
    }
  }
  return sanitized;
}

const auditLogger = (action, resource) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = async function (body) {
      if (res.statusCode < 400) {
        try {
          await AuditLog.create({
            companyId: req.companyId,
            userId: req.user?._id,
            userName: req.user?.name,
            action,
            resource,
            resourceId: req.params?.id || body?.data?._id,
            details: { body: stripSensitive(req.body), response: stripSensitive(body) },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent'),
          });
        } catch (err) {
          console.error('Audit log error:', err.message);
        }
      }
      return originalJson(body);
    };
    next();
  };
};

module.exports = { auditLogger };
