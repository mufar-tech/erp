const Invoice = require('../models/Invoice');
const Purchase = require('../models/Purchase');
const ExcelJS = require('exceljs');

exports.getGSTR1 = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const match = { companyId: req.companyId, status: 'confirmed' };
    if (from || to) {
      match.invoiceDate = {};
      if (from) match.invoiceDate.$gte = new Date(from);
      if (to) match.invoiceDate.$lte = new Date(to);
    }

    const invoices = await Invoice.find(match)
      .select('invoiceNumber invoiceDate customerName customerGstin grandTotal taxableValue cgstTotal sgstTotal igstTotal items')
      .sort({ invoiceDate: -1 })
      .lean();

    const b2b = invoices.filter(i => i.customerGstin);
    const b2c = invoices.filter(i => !i.customerGstin);

    res.json({
      success: true,
      data: {
        summary: {
          totalInvoices: invoices.length,
          totalTaxable: invoices.reduce((a, i) => a + (i.subtotal - i.discountTotal || 0), 0),
          totalCGST: invoices.reduce((a, i) => a + (i.cgstTotal || 0), 0),
          totalSGST: invoices.reduce((a, i) => a + (i.sgstTotal || 0), 0),
          totalIGST: invoices.reduce((a, i) => a + (i.igstTotal || 0), 0),
        },
        b2b,
        b2c,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getGSTR2 = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const match = { companyId: req.companyId, status: 'confirmed' };
    if (from || to) {
      match.purchaseDate = {};
      if (from) match.purchaseDate.$gte = new Date(from);
      if (to) match.purchaseDate.$lte = new Date(to);
    }

    const purchases = await Purchase.find(match)
      .select('purchaseNumber purchaseDate supplierName supplierGstin grandTotal subtotal discountTotal taxTotal')
      .sort({ purchaseDate: -1 })
      .lean();

    res.json({ success: true, data: purchases });
  } catch (error) {
    next(error);
  }
};

exports.getHSNSummary = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const match = { companyId: req.companyId, status: 'confirmed' };
    if (from || to) {
      match.invoiceDate = {};
      if (from) match.invoiceDate.$gte = new Date(from);
      if (to) match.invoiceDate.$lte = new Date(to);
    }

    const hsnSummary = await Invoice.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: { hsn: '$items.hsnCode', taxRate: '$items.taxRate' },
          totalQty: { $sum: '$items.quantity' },
          taxableValue: { $sum: { $subtract: [{ $multiply: ['$items.quantity', '$items.price'] }, '$items.discountAmount'] } },
          taxAmount: { $sum: '$items.taxAmount' },
          cgst: { $sum: '$items.cgst' },
          sgst: { $sum: '$items.sgst' },
        },
      },
      { $sort: { taxableValue: -1 } },
    ]);

    res.json({ success: true, data: hsnSummary });
  } catch (error) {
    next(error);
  }
};

exports.exportGSTR1 = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const match = { companyId: req.companyId, status: 'confirmed' };
    if (from || to) {
      match.invoiceDate = {};
      if (from) match.invoiceDate.$gte = new Date(from);
      if (to) match.invoiceDate.$lte = new Date(to);
    }

    const invoices = await Invoice.find(match).lean();

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('GSTR-1');

    sheet.columns = [
      { header: 'Invoice Number', key: 'invoiceNumber', width: 20 },
      { header: 'Date', key: 'invoiceDate', width: 15 },
      { header: 'Customer', key: 'customerName', width: 25 },
      { header: 'GSTIN', key: 'customerGstin', width: 20 },
      { header: 'Taxable Value', key: 'taxableValue', width: 15 },
      { header: 'CGST', key: 'cgstTotal', width: 12 },
      { header: 'SGST', key: 'sgstTotal', width: 12 },
      { header: 'IGST', key: 'igstTotal', width: 12 },
      { header: 'Total', key: 'grandTotal', width: 15 },
    ];

    invoices.forEach(inv => {
      sheet.addRow({
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.invoiceDate,
        customerName: inv.customerName,
        customerGstin: inv.customerGstin || 'N/A',
        taxableValue: (inv.subtotal - inv.discountTotal).toFixed(2),
        cgstTotal: (inv.cgstTotal || 0).toFixed(2),
        sgstTotal: (inv.sgstTotal || 0).toFixed(2),
        igstTotal: (inv.igstTotal || 0).toFixed(2),
        grandTotal: inv.grandTotal.toFixed(2),
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=gstr1-report.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};
