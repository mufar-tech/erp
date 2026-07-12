const Invoice = require('../models/Invoice');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Ledger = require('../models/Ledger');
const StockMovement = require('../models/StockMovement');
const Notification = require('../models/Notification');
const { generateInvoiceNumber } = require('../utils/helpers');
const { generateInvoicePDF, uploadPDFToCloudinary } = require('../utils/pdf');
const { AppError } = require('../middleware/errorHandler');
const { searchFilter } = require('../utils/search');

exports.getInvoices = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, customerId, paymentStatus, from, to } = req.query;
    const filter = { companyId: req.companyId };
    if (search) Object.assign(filter, searchFilter(['invoiceNumber'], search));
    if (customerId) filter.customerId = customerId;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (from || to) {
      filter.invoiceDate = {};
      if (from) filter.invoiceDate.$gte = new Date(from);
      if (to) filter.invoiceDate.$lte = new Date(to);
    }

    const invoices = await Invoice.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Invoice.countDocuments(filter);

    res.json({ success: true, data: invoices, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!invoice) throw new AppError('Invoice not found', 404);
    res.json({ success: true, data: invoice });
  } catch (error) {
    next(error);
  }
};

exports.createInvoice = async (req, res, next) => {
  try {
    const { customerId, items, ...data } = req.body;

    const customer = await Customer.findOne({ _id: customerId, companyId: req.companyId });
    if (!customer) throw new AppError('Customer not found', 404);

    const invoiceNumber = await generateInvoiceNumber(Invoice, req.companyId, 'INV');

    let subtotal = 0, discountTotal = 0, taxTotal = 0;
    let cgstTotal = 0, sgstTotal = 0, igstTotal = 0;

    const processedItems = await Promise.all(items.map(async (item) => {
      const product = await Product.findOne({ _id: item.productId, companyId: req.companyId });
      if (!product) throw new AppError(`Product ${item.productId} not found`, 404);

      const itemTotal = item.quantity * item.price;
      const itemDiscount = (itemTotal * (item.discountPercent || 0)) / 100;
      const taxableAmount = itemTotal - itemDiscount;
      const taxAmount = (taxableAmount * (item.taxRate || 0)) / 100;
      const cgst = taxAmount / 2;
      const sgst = taxAmount / 2;
      const finalTotal = taxableAmount + taxAmount;

      subtotal += itemTotal;
      discountTotal += itemDiscount;
      taxTotal += taxAmount;
      cgstTotal += cgst;
      sgstTotal += sgst;

      return {
        productId: product._id,
        productName: product.name,
        hsnCode: product.hsnCode,
        unit: product.unit,
        quantity: item.quantity,
        price: item.price,
        discountPercent: item.discountPercent || 0,
        discountAmount: itemDiscount,
        taxRate: item.taxRate || 0,
        taxAmount,
        cgst,
        sgst,
        igst: 0,
        total: finalTotal,
      };
    }));

    const grandTotal = subtotal - discountTotal + taxTotal;

    const invoice = await Invoice.create({
      ...data,
      companyId: req.companyId,
      invoiceNumber,
      customerId: customer._id,
      customerName: customer.name,
      customerGstin: customer.gstin,
      customerAddress: `${customer.billingAddress?.street || ''}, ${customer.billingAddress?.city || ''}`.trim(),
      items: processedItems,
      subtotal,
      discountTotal,
      taxTotal,
      cgstTotal,
      sgstTotal,
      igstTotal,
      grandTotal,
      balanceDue: grandTotal,
    });

    for (const item of processedItems) {
      const product = await Product.findById(item.productId);
      if (product) {
        const prevStock = product.stock;
        product.stock = Math.max(0, product.stock - item.quantity);
        await product.save();

        await StockMovement.create({
          companyId: req.companyId,
          productId: product._id,
          productName: product.name,
          type: 'sales_out',
          quantity: item.quantity,
          previousStock: prevStock,
          newStock: product.stock,
          referenceType: 'invoice',
          referenceId: invoice._id,
        });
      }
    }

    customer.totalPurchases += grandTotal;
    customer.balance += grandTotal;
    customer.lastPurchaseDate = new Date();
    await customer.save();

    const customerBalance = await Ledger.findOne({
      companyId: req.companyId,
      customerId: customer._id,
    }).sort({ entryDate: -1 });

    await Ledger.create({
      companyId: req.companyId,
      entryType: 'sales',
      referenceType: 'Invoice',
      referenceId: invoice._id,
      accountName: customer.name,
      accountType: 'customer',
      customerId: customer._id,
      debit: grandTotal,
      credit: 0,
      balance: (customerBalance?.balance || 0) + grandTotal,
      description: `Invoice ${invoiceNumber}`,
      entryDate: new Date(),
    });

    await Ledger.create({
      companyId: req.companyId,
      entryType: 'sales',
      referenceType: 'Invoice',
      referenceId: invoice._id,
      accountName: 'Sales Account',
      accountType: 'income',
      debit: 0,
      credit: grandTotal,
      balance: grandTotal,
      description: `Sales Invoice ${invoiceNumber}`,
      entryDate: new Date(),
    });

    res.status(201).json({ success: true, data: invoice });
  } catch (error) {
    next(error);
  }
};

exports.updateInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!invoice) throw new AppError('Invoice not found', 404);
    res.json({ success: true, data: invoice });
  } catch (error) {
    next(error);
  }
};

exports.deleteInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      { status: 'cancelled' },
      { new: true }
    );
    if (!invoice) throw new AppError('Invoice not found', 404);

    for (const item of invoice.items) {
      const product = await Product.findById(item.productId);
      if (product) {
        const prevStock = product.stock;
        product.stock += item.quantity;
        await product.save();

        await StockMovement.create({
          companyId: req.companyId,
          productId: product._id,
          productName: product.name,
          type: 'return_in',
          quantity: item.quantity,
          previousStock: prevStock,
          newStock: product.stock,
          referenceType: 'invoice_cancelled',
          referenceId: invoice._id,
        });
      }
    }

    res.json({ success: true, message: 'Invoice cancelled successfully' });
  } catch (error) {
    next(error);
  }
};

exports.generatePDF = async (req, res, next) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!invoice) throw new AppError('Invoice not found', 404);

    const Company = require('../models/Company');
    const company = await Company.findById(req.companyId);

    const pdfBuffer = await generateInvoicePDF(invoice, company);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=INV-${invoice.invoiceNumber}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};
