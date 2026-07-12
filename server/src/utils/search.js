const { safeRegex } = require('./sanitize');

function searchFilter(fields, searchTerm) {
  if (!searchTerm || typeof searchTerm !== 'string' || !searchTerm.trim()) return {};
  const term = safeRegex(searchTerm, 100);
  if (!term) return {};
  return {
    $or: fields.map(f => ({ [f]: { $regex: term, $options: 'i' } })),
  };
}

module.exports = { searchFilter };
