const MONGO_OP_KEYS = ['$', '{', '}', '.'];

function stripMongoOps(obj) {
  if (Array.isArray(obj)) return obj.map(stripMongoOps);
  if (obj && typeof obj === 'object') {
    const sanitized = {};
    for (const key of Object.keys(obj)) {
      if (MONGO_OP_KEYS.some(op => key.startsWith(op))) continue;
      sanitized[key] = stripMongoOps(obj[key]);
    }
    return sanitized;
  }
  return obj;
}

function pick(obj, allowedFields) {
  const result = {};
  for (const key of allowedFields) {
    if (obj[key] !== undefined) result[key] = obj[key];
  }
  return result;
}

function escapeRegex(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function safeRegex(str, maxLen = 100) {
  if (typeof str !== 'string') return '';
  return escapeRegex(str.slice(0, maxLen));
}

module.exports = { stripMongoOps, pick, escapeRegex, safeRegex };
