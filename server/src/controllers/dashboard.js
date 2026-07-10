const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const Invoice = require('../models/Invoice');
const Purchase = require('../models/Purchase');
const Expense = require('../models/Expense');
const Payment = require('../models/Payment');
const Lead = require('../models/Lead');

exports.getDashboard = async (req, res, next) => {
  try {
    const { companyId } = req;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);

    const [
      todaySales,
      todayPurchases,
      totalCustomers,
      totalSuppliers,
      lowStockProducts,
      monthlyRevenue,
      monthlyExpenses,
      pendingPayments,
      pendingReceivables,
      topCustomers,
      topProducts,
      recentTransactions,
      leadsByStage,
      todayPayments,
    ] = await Promise.all([
      Invoice.aggregate([
        { $match: { companyId: companyId, invoiceDate: { $gte: today, $lte: endOfDay }, status: 'confirmed' } },
        { $group: { _id: null, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Purchase.aggregate([
        { $match: { companyId: companyId, purchaseDate: { $gte: today, $lte: endOfDay }, status: 'confirmed' } },
        { $group: { _id: null, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Customer.countDocuments({ companyId, isActive: true }),
      Supplier.countDocuments({ companyId, isActive: true }),
      Product.find({ companyId, isActive: true, $expr: { $lte: ['$stock', '$lowStockAlert'] } })
        .sort({ stock: 1 })
        .limit(10)
        .lean(),
      Invoice.aggregate([
        { $match: { companyId: companyId, invoiceDate: { $gte: startOfMonth, $lte: endOfMonth }, status: 'confirmed' } },
        { $group: { _id: null, total: { $sum: '$grandTotal' } } },
      ]),
      Expense.aggregate([
        { $match: { companyId: companyId, expenseDate: { $gte: startOfMonth, $lte: endOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Invoice.find({ companyId, paymentStatus: { $in: ['unpaid', 'partial'] }, status: 'confirmed' })
        .select('invoiceNumber customerName grandTotal balanceDue dueDate')
        .sort({ dueDate: 1 })
        .limit(10)
        .lean(),
      Invoice.aggregate([
        { $match: { companyId: companyId, paymentStatus: { $in: ['unpaid', 'partial'] }, status: 'confirmed' } },
        { $group: { _id: null, total: { $sum: '$balanceDue' } } },
      ]),
      Customer.find({ companyId, isActive: true }).sort({ totalPurchases: -1 }).limit(5).lean(),
      Invoice.aggregate([
        { $match: { companyId: companyId, status: 'confirmed' } },
        { $unwind: '$items' },
        { $group: { _id: '$items.productName', totalQty: { $sum: '$items.quantity' }, totalRevenue: { $sum: '$items.total' } } },
        { $sort: { totalRevenue: -1 } },
        { $limit: 10 },
      ]),
      Invoice.find({ companyId, status: 'confirmed' })
        .select('invoiceNumber customerName grandTotal paymentStatus createdAt')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Lead.aggregate([
        { $match: { companyId: companyId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { companyId: companyId, paymentDate: { $gte: today, $lte: endOfDay }, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    const monthlyRevenueData = await Invoice.aggregate([
      { $match: { companyId: companyId, status: 'confirmed', invoiceDate: { $gte: new Date(today.getFullYear(), today.getMonth() - 11, 1) } } },
      {
        $group: {
          _id: { year: { $year: '$invoiceDate' }, month: { $month: '$invoiceDate' } },
          total: { $sum: '$grandTotal' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    res.json({
      success: true,
      data: {
        todaySales: todaySales[0] || { total: 0, count: 0 },
        todayPurchases: todayPurchases[0] || { total: 0, count: 0 },
        todayPayments: todayPayments[0] || { total: 0 },
        totalCustomers,
        totalSuppliers,
        lowStockProducts,
        monthlyRevenue: monthlyRevenue[0]?.total || 0,
        monthlyExpenses: monthlyExpenses[0]?.total || 0,
        monthlyProfit: (monthlyRevenue[0]?.total || 0) - (monthlyExpenses[0]?.total || 0),
        pendingPayments: pendingPayments[0]?.total || 0,
        pendingReceivables: pendingReceivables[0]?.total || 0,
        topCustomers,
        topProducts,
        recentTransactions,
        leadsByStage,
        monthlyRevenueData,
      },
    });
  } catch (error) {
    next(error);
  }
};
