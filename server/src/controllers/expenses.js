const Expense = require('../models/Expense');
const Ledger = require('../models/Ledger');
const { AppError } = require('../middleware/errorHandler');

exports.getExpenses = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category, from, to, paymentMethod } = req.query;
    const filter = { companyId: req.companyId };
    if (category) filter.category = category;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (from || to) {
      filter.expenseDate = {};
      if (from) filter.expenseDate.$gte = new Date(from);
      if (to) filter.expenseDate.$lte = new Date(to);
    }

    const expenses = await Expense.find(filter).sort({ expenseDate: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Expense.countDocuments(filter);
    res.json({ success: true, data: expenses, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!expense) throw new AppError('Expense not found', 404);
    res.json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
};

exports.createExpense = async (req, res, next) => {
  try {
    const expense = await Expense.create({ ...req.body, companyId: req.companyId });

    const lastBalance = await Ledger.findOne({ companyId: req.companyId, accountName: 'Expenses' }).sort({ entryDate: -1 });

    await Ledger.create({
      companyId: req.companyId,
      entryType: 'expense',
      referenceType: 'Expense',
      referenceId: expense._id,
      accountName: expense.category,
      accountType: 'expense',
      debit: expense.amount,
      credit: 0,
      balance: (lastBalance?.balance || 0) + expense.amount,
      description: expense.description || `Expense - ${expense.category}`,
      entryDate: expense.expenseDate,
    });

    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
};

exports.updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!expense) throw new AppError('Expense not found', 404);
    res.json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
};

exports.deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!expense) throw new AppError('Expense not found', 404);
    res.json({ success: true, message: 'Expense deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getExpenseCategories = async (req, res, next) => {
  try {
    const categories = await Expense.distinct('category', { companyId: req.companyId });
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

exports.getExpenseSummary = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const filter = { companyId: req.companyId };
    if (from || to) {
      filter.expenseDate = {};
      if (from) filter.expenseDate.$gte = new Date(from);
      if (to) filter.expenseDate.$lte = new Date(to);
    }

    const summary = await Expense.aggregate([
      { $match: filter },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    const totalExpenses = summary.reduce((acc, s) => acc + s.total, 0);

    res.json({ success: true, data: { summary, total: totalExpenses } });
  } catch (error) {
    next(error);
  }
};
