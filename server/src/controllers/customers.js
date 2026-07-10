const Customer = require('../models/Customer');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const { AppError } = require('../middleware/errorHandler');

exports.getCustomers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, isActive } = req.query;
    const filter = { companyId: req.companyId };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const customers = await Customer.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Customer.countDocuments(filter);

    res.json({ success: true, data: customers, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!customer) throw new AppError('Customer not found', 404);
    res.json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
};

exports.createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create({ ...req.body, companyId: req.companyId });
    res.status(201).json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
};

exports.updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!customer) throw new AppError('Customer not found', 404);
    res.json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
};

exports.deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!customer) throw new AppError('Customer not found', 404);
    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getCustomerLedger = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 50, from, to } = req.query;
    const filter = { companyId: req.companyId, customerId: id };
    if (from || to) {
      filter.entryDate = {};
      if (from) filter.entryDate.$gte = new Date(from);
      if (to) filter.entryDate.$lte = new Date(to);
    }

    const Ledger = require('../models/Ledger');
    const entries = await Ledger.find(filter).sort({ entryDate: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Ledger.countDocuments(filter);

    res.json({ success: true, data: entries, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getCustomerStatement = async (req, res, next) => {
  try {
    const { id } = req.params;
    const customer = await Customer.findOne({ _id: id, companyId: req.companyId });
    if (!customer) throw new AppError('Customer not found', 404);

    const invoices = await Invoice.find({ companyId: req.companyId, customerId: id, status: 'confirmed' })
      .select('invoiceNumber invoiceDate grandTotal amountPaid balanceDue paymentStatus')
      .sort({ invoiceDate: -1 })
      .lean();

    const payments = await Payment.find({ companyId: req.companyId, customerId: id, status: 'completed' })
      .select('amount paymentDate paymentMethod referenceNumber')
      .sort({ paymentDate: -1 })
      .lean();

    res.json({ success: true, data: { customer, invoices, payments, balance: customer.balance } });
  } catch (error) {
    next(error);
  }
};
