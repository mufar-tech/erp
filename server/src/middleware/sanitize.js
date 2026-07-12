const { stripMongoOps } = require('../utils/sanitize');

const sanitizeBody = (req, res, next) => {
  if (req.body) req.body = stripMongoOps(req.body);
  next();
};

module.exports = { sanitizeBody };
