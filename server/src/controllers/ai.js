const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Invoice = require('../models/Invoice');
const Expense = require('../models/Expense');
const Payment = require('../models/Payment');
const Purchase = require('../models/Purchase');
const Lead = require('../models/Lead');

const queryHandlers = {
  'top customer': async (companyId) => {
    const customers = await Customer.find({ companyId, isActive: true })
      .sort({ totalPurchases: -1 }).limit(10).lean();
    return { intent: 'top_customers', data: customers.map(c => ({ name: c.name, totalPurchases: c.totalPurchases, balance: c.balance })) };
  },
  'low stock': async (companyId) => {
    const products = await Product.find({
      companyId, isActive: true,
      $expr: { $lte: ['$stock', '$lowStockAlert'] },
    }).sort({ stock: 1 }).limit(20).lean();
    return { intent: 'low_stock', data: products.map(p => ({ name: p.name, stock: p.stock, alertAt: p.lowStockAlert })) };
  },
  'unpaid invoice': async (companyId) => {
    const invoices = await Invoice.find({
      companyId, paymentStatus: { $in: ['unpaid', 'partial'] }, status: 'confirmed',
    }).sort({ dueDate: 1 }).limit(20).lean();
    const total = invoices.reduce((a, i) => a + i.balanceDue, 0);
    return { intent: 'unpaid_invoices', data: invoices.map(i => ({ invoice: i.invoiceNumber, customer: i.customerName, amount: i.grandTotal, due: i.balanceDue, dueDate: i.dueDate })), total };
  },
  'monthly profit': async (companyId) => {
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59, 999);

    const revenue = await Invoice.aggregate([
      { $match: { companyId, invoiceDate: { $gte: startOfMonth, $lte: endOfMonth }, status: 'confirmed' } },
      { $group: { _id: null, total: { $sum: '$grandTotal' } } },
    ]);

    const expenses = await Expense.aggregate([
      { $match: { companyId, expenseDate: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const revTotal = revenue[0]?.total || 0;
    const expTotal = expenses[0]?.total || 0;
    return { intent: 'monthly_profit', data: { revenue: revTotal, expenses: expTotal, profit: revTotal - expTotal, month: new Date().toLocaleString('default', { month: 'long' }) } };
  },
  'sales prediction': async (companyId) => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlySales = await Invoice.aggregate([
      { $match: { companyId, invoiceDate: { $gte: sixMonthsAgo }, status: 'confirmed' } },
      {
        $group: {
          _id: { year: { $year: '$invoiceDate' }, month: { $month: '$invoiceDate' } },
          total: { $sum: '$grandTotal' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const avgSales = monthlySales.length > 0
      ? monthlySales.reduce((a, m) => a + m.total, 0) / monthlySales.length
      : 0;

    return { intent: 'sales_prediction', data: { monthlySales, averageMonthlySales: avgSales, predictedNextMonth: avgSales * 1.1 } };
  },
  'today summary': async (companyId) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const sales = await Invoice.aggregate([
      { $match: { companyId, invoiceDate: { $gte: today, $lte: endOfDay }, status: 'confirmed' } },
      { $group: { _id: null, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
    ]);

    const payments = await Payment.aggregate([
      { $match: { companyId, paymentDate: { $gte: today, $lte: endOfDay }, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    return { intent: 'today_summary', data: { sales: sales[0]?.total || 0, salesCount: sales[0]?.count || 0, payments: payments[0]?.total || 0, paymentsCount: payments[0]?.count || 0 } };
  },
  'pending dues': async (companyId) => {
    const overdueInvoices = await Invoice.find({
      companyId, paymentStatus: { $in: ['unpaid', 'partial'] }, status: 'confirmed', dueDate: { $lt: new Date() },
    }).sort({ dueDate: 1 }).limit(20).lean();

    const totalOverdue = overdueInvoices.reduce((a, i) => a + i.balanceDue, 0);
    return { intent: 'pending_dues', data: overdueInvoices.map(i => ({ invoice: i.invoiceNumber, customer: i.customerName, amount: i.balanceDue, dueDate: i.dueDate, daysOverdue: Math.floor((new Date() - new Date(i.dueDate)) / (1000 * 60 * 60 * 24)) })), totalOverdue };
  },
  'lead summary': async (companyId) => {
    const stages = await Lead.aggregate([
      { $match: { companyId } },
      { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$dealValue' } } },
    ]);
    return { intent: 'lead_summary', data: stages };
  },
};

exports.query = async (req, res, next) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ success: false, message: 'Question is required' });
    }

    const q = question.toLowerCase();

    let result = null;
    for (const [key, handler] of Object.entries(queryHandlers)) {
      if (q.includes(key)) {
        result = await handler(req.companyId);
        break;
      }
    }

    if (!result) {
      if (q.includes('customer') || q.includes('client')) {
        result = await queryHandlers['top customer'](req.companyId);
        result.intent = 'customer_query';
      } else if (q.includes('stock') || q.includes('inventory') || q.includes('product')) {
        result = await queryHandlers['low stock'](req.companyId);
        result.intent = 'product_query';
      } else if (q.includes('profit') || q.includes('revenue') || q.includes('income')) {
        result = await queryHandlers['monthly profit'](req.companyId);
      } else if (q.includes('invoice') || q.includes('bill') || q.includes('unpaid') || q.includes('due')) {
        result = await queryHandlers['unpaid invoice'](req.companyId);
      } else {
        result = await queryHandlers['today summary'](req.companyId);
      }
    }

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
