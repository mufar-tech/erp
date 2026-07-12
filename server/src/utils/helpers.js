const { safeRegex } = require('./sanitize');

const generateInvoiceNumber = async (Model, companyId, prefix = 'INV') => {
  const count = await Model.countDocuments({ companyId });
  const year = new Date().getFullYear().toString().slice(-2);
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const serial = String(count + 1).padStart(4, '0');
  return `${prefix}-${year}${month}-${serial}`;
};

const generatePurchaseNumber = async (companyId) => {
  return generateInvoiceNumber(null, companyId, 'PUR');
};

const paginate = (query, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  return query.skip(skip).limit(limit);
};

const getPaginationMeta = (total, page = 1, limit = 20) => ({
  total,
  page: Number(page),
  limit: Number(limit),
  pages: Math.ceil(total / limit),
  hasNext: Number(page) * Number(limit) < total,
  hasPrev: Number(page) > 1,
});

const buildFilter = (query, allowedFields) => {
  const filter = {};
  for (const field of allowedFields) {
    if (query[field] !== undefined) {
      if (typeof query[field] === 'string') {
        filter[field] = { $regex: safeRegex(query[field]), $options: 'i' };
      } else {
        const sanitized = JSON.parse(JSON.stringify(query[field]));
        filter[field] = sanitized;
      }
    }
  }
  return filter;
};

const calculateStockValue = (products) => {
  return products.reduce((total, p) => total + (p.stock * p.costPrice), 0);
};

module.exports = {
  generateInvoiceNumber,
  generatePurchaseNumber,
  paginate,
  getPaginationMeta,
  buildFilter,
  calculateStockValue,
};
