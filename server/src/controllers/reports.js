const Invoice = require('../models/Invoice');
const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Expense = require('../models/Expense');
const ExcelJS = require('exceljs');

exports.getSalesReport = async (req, res, next) => {
  try {
    const { from, to, groupBy = 'day' } = req.query;
    const match = { companyId: req.companyId, status: 'confirmed' };
    if (from || to) {
      match.invoiceDate = {};
      if (from) match.invoiceDate.$gte = new Date(from);
      if (to) match.invoiceDate.$lte = new Date(to);
    }

    let groupId;
    if (groupBy === 'month') {
      groupId = { year: { $year: '$invoiceDate' }, month: { $month: '$invoiceDate' } };
    } else if (groupBy === 'year') {
      groupId = { year: { $year: '$invoiceDate' } };
    } else {
      groupId = { year: { $year: '$invoiceDate' }, month: { $month: '$invoiceDate' }, day: { $dayOfMonth: '$invoiceDate' } };
    }

    const report = await Invoice.aggregate([
      { $match: match },
      { $group: { _id: groupId, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);

    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

exports.getPurchaseReport = async (req, res, next) => {
  try {
    const { from, to, groupBy = 'day' } = req.query;
    const match = { companyId: req.companyId, status: 'confirmed' };
    if (from || to) {
      match.purchaseDate = {};
      if (from) match.purchaseDate.$gte = new Date(from);
      if (to) match.purchaseDate.$lte = new Date(to);
    }

    let groupId;
    if (groupBy === 'month') {
      groupId = { year: { $year: '$purchaseDate' }, month: { $month: '$purchaseDate' } };
    } else if (groupBy === 'year') {
      groupId = { year: { $year: '$purchaseDate' } };
    } else {
      groupId = { year: { $year: '$purchaseDate' }, month: { $month: '$purchaseDate' }, day: { $dayOfMonth: '$purchaseDate' } };
    }

    const report = await Purchase.aggregate([
      { $match: match },
      { $group: { _id: groupId, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);

    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

exports.getStockReport = async (req, res, next) => {
  try {
    const products = await Product.find({ companyId: req.companyId, isActive: true })
      .populate('categoryId', 'name')
      .sort({ stock: 1 })
      .lean();

    const stockValue = products.reduce((a, p) => a + (p.stock * p.costPrice), 0);
    const lowStockProducts = products.filter(p => p.stock <= p.lowStockAlert);

    res.json({ success: true, data: { products, stockValue, lowStockCount: lowStockProducts.length, totalProducts: products.length } });
  } catch (error) {
    next(error);
  }
};

exports.getCustomerReport = async (req, res, next) => {
  try {
    const customers = await Customer.find({ companyId: req.companyId, isActive: true })
      .sort({ totalPurchases: -1 })
      .lean();

    const totalOutstanding = customers.reduce((a, c) => a + c.balance, 0);

    res.json({ success: true, data: { customers, totalOutstanding, totalCustomers: customers.length } });
  } catch (error) {
    next(error);
  }
};

exports.getSupplierReport = async (req, res, next) => {
  try {
    const suppliers = await Supplier.find({ companyId: req.companyId, isActive: true })
      .sort({ totalPurchases: -1 })
      .lean();

    const totalDue = suppliers.reduce((a, s) => a + s.balance, 0);

    res.json({ success: true, data: { suppliers, totalDue, totalSuppliers: suppliers.length } });
  } catch (error) {
    next(error);
  }
};

exports.getTaxReport = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const match = { companyId: req.companyId, status: 'confirmed' };
    if (from || to) {
      match.invoiceDate = {};
      if (from) match.invoiceDate.$gte = new Date(from);
      if (to) match.invoiceDate.$lte = new Date(to);
    }

    const taxReport = await Invoice.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalTax: { $sum: '$taxTotal' },
          totalCgst: { $sum: '$cgstTotal' },
          totalSgst: { $sum: '$sgstTotal' },
          totalIgst: { $sum: '$igstTotal' },
          taxableValue: { $sum: { $subtract: ['$subtotal', '$discountTotal'] } },
          totalSales: { $sum: '$grandTotal' },
        },
      },
    ]);

    const hsnSummary = await Invoice.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.hsnCode',
          totalQty: { $sum: '$items.quantity' },
          taxableValue: { $sum: { $subtract: [{ $multiply: ['$items.quantity', '$items.price'] }, '$items.discountAmount'] } },
          taxAmount: { $sum: '$items.taxAmount' },
        },
      },
      { $sort: { taxableValue: -1 } },
    ]);

    res.json({ success: true, data: { summary: taxReport[0] || {}, hsnSummary } });
  } catch (error) {
    next(error);
  }
};

exports.exportToExcel = async (req, res, next) => {
  try {
    const { type } = req.params;
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(type.charAt(0).toUpperCase() + type.slice(1));

    let data;
    const headers = [];

    switch (type) {
      case 'sales':
        data = await Invoice.find({ companyId: req.companyId, status: 'confirmed' }).lean();
        headers.push('Invoice #', 'Customer', 'Date', 'Subtotal', 'Tax', 'Total', 'Status');
        data.forEach(d => sheet.addRow([d.invoiceNumber, d.customerName, d.invoiceDate, d.subtotal, d.taxTotal, d.grandTotal, d.paymentStatus]));
        break;
      case 'customers':
        data = await Customer.find({ companyId: req.companyId }).lean();
        headers.push('Name', 'Email', 'Phone', 'GSTIN', 'Balance', 'Total Purchases');
        data.forEach(d => sheet.addRow([d.name, d.email, d.phone, d.gstin, d.balance, d.totalPurchases]));
        break;
      case 'products':
        data = await Product.find({ companyId: req.companyId }).lean();
        headers.push('Name', 'SKU', 'Barcode', 'Price', 'Cost', 'Stock', 'Category');
        data.forEach(d => sheet.addRow([d.name, d.sku, d.barcode, d.price, d.costPrice, d.stock, d.categoryId]));
        break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid export type' });
    }

    sheet.insertRow(1, headers);
    sheet.getRow(1).font = { bold: true };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${type}-report.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};
