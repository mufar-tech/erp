const AuditLog = require('../models/AuditLog');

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
            details: { body: req.body, response: body },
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
