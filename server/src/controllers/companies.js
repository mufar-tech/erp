const Company = require('../models/Company');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const Invoice = require('../models/Invoice');
const Purchase = require('../models/Purchase');
const Expense = require('../models/Expense');
const Payment = require('../models/Payment');
const Ledger = require('../models/Ledger');
const { AppError } = require('../middleware/errorHandler');

exports.getAllCompanies = async (req, res, next) => {
  try {
    const companies = await Company.find().sort({ createdAt: -1 }).lean();

    const companiesWithStats = await Promise.all(companies.map(async (c) => {
      const userCount = await User.countDocuments({ companyId: c._id });
      const adminUsers = await User.find({ companyId: c._id, role: { $in: ['super_admin', 'admin'] } })
        .select('name email role lastLogin isActive')
        .lean();
      const invoiceCount = await Invoice.countDocuments({ companyId: c._id });
      const totalRevenue = await Invoice.aggregate([
        { $match: { companyId: c._id, status: 'confirmed' } },
        { $group: { _id: null, total: { $sum: '$grandTotal' } } },
      ]);
      return {
        ...c,
        userCount,
        adminUsers,
        invoiceCount,
        totalRevenue: totalRevenue[0]?.total || 0,
      };
    }));

    res.json({ success: true, data: companiesWithStats });
  } catch (error) {
    next(error);
  }
};

exports.toggleCompanyStatus = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) throw new AppError('Company not found', 404);

    if (company._id.toString() === req.companyId.toString()) {
      throw new AppError('Cannot deactivate your own company', 400);
    }

    company.isActive = !company.isActive;
    await company.save();

    await User.updateMany({ companyId: company._id }, { isActive: company.isActive });

    res.json({ success: true, data: company, message: `Company ${company.isActive ? 'activated' : 'deactivated'}. Users ${company.isActive ? 'reactivated' : 'deactivated'}.` });
  } catch (error) {
    next(error);
  }
};

exports.reactivateUsers = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) throw new AppError('Company not found', 404);

    const result = await User.updateMany({ companyId: company._id }, { isActive: true });
    res.json({ success: true, message: `${result.modifiedCount} users reactivated.` });
  } catch (error) {
    next(error);
  }
};

exports.updateSubscription = async (req, res, next) => {
  try {
    const { plan, startDate, endDate, status } = req.body;
    const company = await Company.findById(req.params.id);
    if (!company) throw new AppError('Company not found', 404);

    company.subscription = {
      plan: plan || company.subscription.plan,
      startDate: startDate ? new Date(startDate) : company.subscription.startDate,
      endDate: endDate ? new Date(endDate) : company.subscription.endDate,
      status: status || company.subscription.status,
    };
    await company.save();

    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

exports.getCompanyStats = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) throw new AppError('Company not found', 404);

    const [userCount, customerCount, supplierCount, productCount, invoiceCount, purchaseCount, expenseCount] = await Promise.all([
      User.countDocuments({ companyId: company._id }),
      Customer.countDocuments({ companyId: company._id }),
      Supplier.countDocuments({ companyId: company._id }),
      Product.countDocuments({ companyId: company._id }),
      Invoice.countDocuments({ companyId: company._id }),
      Purchase.countDocuments({ companyId: company._id }),
      Expense.countDocuments({ companyId: company._id }),
    ]);

    const totalRevenue = await Invoice.aggregate([
      { $match: { companyId: company._id, status: 'confirmed' } },
      { $group: { _id: null, total: { $sum: '$grandTotal' } } },
    ]);

    const totalPurchases = await Purchase.aggregate([
      { $match: { companyId: company._id, status: 'confirmed' } },
      { $group: { _id: null, total: { $sum: '$grandTotal' } } },
    ]);

    const totalExpenses = await Expense.aggregate([
      { $match: { companyId: company._id } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    res.json({
      success: true,
      data: {
        company: { id: company._id, name: company.name, email: company.email },
        records: { users: userCount, customers: customerCount, suppliers: supplierCount, products: productCount, invoices: invoiceCount, purchases: purchaseCount, expenses: expenseCount },
        finances: {
          totalRevenue: totalRevenue[0]?.total || 0,
          totalPurchases: totalPurchases[0]?.total || 0,
          totalExpenses: totalExpenses[0]?.total || 0,
          netProfit: (totalRevenue[0]?.total || 0) - (totalPurchases[0]?.total || 0) - (totalExpenses[0]?.total || 0),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteCompany = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) throw new AppError('Company not found', 404);

    if (company._id.toString() === req.companyId.toString()) {
      throw new AppError('Cannot delete your own company', 400);
    }

    const models = [User, Customer, Supplier, Product, Invoice, Purchase, Expense, Payment, Ledger];
    const results = await Promise.all(models.map(async (Model) => {
      const count = await Model.countDocuments({ companyId: company._id });
      await Model.deleteMany({ companyId: company._id });
      return { model: Model.modelName, deleted: count };
    }));

    await Company.findByIdAndDelete(company._id);

    res.json({ success: true, message: 'Company and all associated data deleted permanently.', data: { deleted: results } });
  } catch (error) {
    next(error);
  }
};
