const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Purchase = require('../models/Purchase');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Ledger = require('../models/Ledger');
const { AppError } = require('../middleware/errorHandler');

exports.getPayments = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, paymentType, referenceType, from, to } = req.query;
    const filter = { companyId: req.companyId };
    if (paymentType) filter.paymentType = paymentType;
    if (referenceType) filter.referenceType = referenceType;
    if (from || to) {
      filter.paymentDate = {};
      if (from) filter.paymentDate.$gte = new Date(from);
      if (to) filter.paymentDate.$lte = new Date(to);
    }

    const payments = await Payment.find(filter)
      .populate('customerId', 'name')
      .populate('supplierId', 'name')
      .sort({ paymentDate: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Payment.countDocuments(filter);
    res.json({ success: true, data: payments, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.createPayment = async (req, res, next) => {
  try {
    const { paymentType, referenceType, referenceId, customerId, supplierId, amount, ...data } = req.body;

    const payment = await Payment.create({
      ...data,
      companyId: req.companyId,
      paymentType,
      referenceType,
      referenceId,
      customerId,
      supplierId,
      amount,
    });

    if (referenceType === 'invoice' && referenceId) {
      const invoice = await Invoice.findOne({ _id: referenceId, companyId: req.companyId });
      if (invoice) {
        const newPaid = (invoice.amountPaid || 0) + amount;
        const newBalance = Math.max(0, invoice.grandTotal - newPaid);
        invoice.amountPaid = newPaid;
        invoice.balanceDue = newBalance;
        invoice.paymentStatus = newBalance <= 0 ? 'paid' : 'partial';
        await invoice.save();

        const customer = await Customer.findById(invoice.customerId);
        if (customer) {
          customer.balance -= amount;
          customer.totalPaid += amount;
          await customer.save();
        }
      }
    }

    if (referenceType === 'purchase' && referenceId) {
      const purchase = await Purchase.findOne({ _id: referenceId, companyId: req.companyId });
      if (purchase) {
        const newPaid = (purchase.amountPaid || 0) + amount;
        const newBalance = Math.max(0, purchase.grandTotal - newPaid);
        purchase.amountPaid = newPaid;
        purchase.balanceDue = newBalance;
        purchase.paymentStatus = newBalance <= 0 ? 'paid' : 'partial';
        await purchase.save();
      }
    }

    if (customerId) {
      const customerBalance = await Ledger.findOne({ companyId: req.companyId, customerId }).sort({ entryDate: -1 });
      await Ledger.create({
        companyId: req.companyId,
        entryType: 'payment_received',
        referenceType: 'Payment',
        referenceId: payment._id,
        accountName: 'Cash/Bank',
        accountType: 'asset',
        customerId,
        debit: amount,
        credit: 0,
        balance: (customerBalance?.balance || 0) - amount,
        description: `Payment received - ${data.paymentMethod}`,
        entryDate: payment.paymentDate,
      });
    }

    if (supplierId) {
      const supplierBalance = await Ledger.findOne({ companyId: req.companyId, supplierId }).sort({ entryDate: -1 });
      await Ledger.create({
        companyId: req.companyId,
        entryType: 'payment_made',
        referenceType: 'Payment',
        referenceId: payment._id,
        accountName: 'Cash/Bank',
        accountType: 'asset',
        supplierId,
        debit: 0,
        credit: amount,
        balance: (supplierBalance?.balance || 0) - amount,
        description: `Payment made - ${data.paymentMethod}`,
        entryDate: payment.paymentDate,
      });
    }

    res.status(201).json({ success: true, data: payment });
  } catch (error) {
    next(error);
  }
};

exports.deletePayment = async (req, res, next) => {
  try {
    const payment = await Payment.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!payment) throw new AppError('Payment not found', 404);
    res.json({ success: true, message: 'Payment deleted successfully' });
  } catch (error) {
    next(error);
  }
};
