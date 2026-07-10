const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const Payment = require('../models/Payment');
const { AppError } = require('../middleware/errorHandler');

exports.getSuppliers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, isActive } = req.query;
    const filter = { companyId: req.companyId };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const suppliers = await Supplier.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Supplier.countDocuments(filter);
    res.json({ success: true, data: suppliers, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!supplier) throw new AppError('Supplier not found', 404);
    res.json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

exports.createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create({ ...req.body, companyId: req.companyId });
    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

exports.updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!supplier) throw new AppError('Supplier not found', 404);
    res.json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

exports.deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!supplier) throw new AppError('Supplier not found', 404);
    res.json({ success: true, message: 'Supplier deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getSupplierLedger = async (req, res, next) => {
  try {
    const { id } = req.params;
    const Ledger = require('../models/Ledger');
    const entries = await Ledger.find({ companyId: req.companyId, supplierId: id }).sort({ entryDate: -1 });
    res.json({ success: true, data: entries });
  } catch (error) {
    next(error);
  }
};
