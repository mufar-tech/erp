const mongoose = require('mongoose');
const Ledger = require('../models/Ledger');

exports.getLedgerEntries = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, accountType, from, to, customerId, supplierId } = req.query;
    const filter = { companyId: req.companyId };
    if (accountType) filter.accountType = accountType;
    if (customerId) filter.customerId = customerId;
    if (supplierId) filter.supplierId = supplierId;
    if (from || to) {
      filter.entryDate = {};
      if (from) filter.entryDate.$gte = new Date(from);
      if (to) filter.entryDate.$lte = new Date(to);
    }

    const entries = await Ledger.find(filter).sort({ entryDate: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Ledger.countDocuments(filter);
    res.json({ success: true, data: entries, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getTrialBalance = async (req, res, next) => {
  try {
    const result = await Ledger.aggregate([
      { $match: { companyId: req.companyId } },
      {
        $group: {
          _id: { accountName: '$accountName', accountType: '$accountType' },
          totalDebit: { $sum: '$debit' },
          totalCredit: { $sum: '$credit' },
        },
      },
      { $sort: { '_id.accountType': 1, '_id.accountName': 1 } },
    ]);

    const totalDebit = result.reduce((a, r) => a + r.totalDebit, 0);
    const totalCredit = result.reduce((a, r) => a + r.totalCredit, 0);

    res.json({ success: true, data: { entries: result, totalDebit, totalCredit } });
  } catch (error) {
    next(error);
  }
};

exports.getProfitAndLoss = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) dateFilter.$lte = new Date(to);

    const match = { companyId: req.companyId };
    if (from || to) match.entryDate = dateFilter;

    const income = await Ledger.aggregate([
      { $match: { ...match, accountType: 'income' } },
      { $group: { _id: '$accountName', total: { $sum: '$credit' } } },
    ]);

    const expenses = await Ledger.aggregate([
      { $match: { ...match, accountType: 'expense' } },
      { $group: { _id: '$accountName', total: { $sum: '$debit' } } },
    ]);

    const totalIncome = income.reduce((a, i) => a + i.total, 0);
    const totalExpenses = expenses.reduce((a, e) => a + e.total, 0);
    const netProfit = totalIncome - totalExpenses;

    res.json({ success: true, data: { income, expenses, totalIncome, totalExpenses, netProfit } });
  } catch (error) {
    next(error);
  }
};

exports.getBalanceSheet = async (req, res, next) => {
  try {
    const match = { companyId: req.companyId };

    const assets = await Ledger.aggregate([
      { $match: { ...match, accountType: 'asset' } },
      { $group: { _id: '$accountName', total: { $sum: { $subtract: ['$debit', '$credit'] } } } },
    ]);

    const liabilities = await Ledger.aggregate([
      { $match: { ...match, accountType: 'liability' } },
      { $group: { _id: '$accountName', total: { $sum: { $subtract: ['$credit', '$debit'] } } } },
    ]);

    const equity = await Ledger.aggregate([
      { $match: { ...match, accountType: 'equity' } },
      { $group: { _id: '$accountName', total: { $sum: { $subtract: ['$credit', '$debit'] } } } },
    ]);

    const totalAssets = assets.reduce((a, i) => a + i.total, 0);
    const totalLiabilities = liabilities.reduce((a, l) => a + l.total, 0);
    const totalEquity = equity.reduce((a, e) => a + e.total, 0);

    res.json({ success: true, data: { assets, liabilities, equity, totalAssets, totalLiabilities, totalEquity } });
  } catch (error) {
    next(error);
  }
};

exports.createJournalEntry = async (req, res, next) => {
  try {
    const { entries, description, entryDate } = req.body;

    for (const entry of entries) {
      await Ledger.create({
        companyId: req.companyId,
        entryType: 'journal',
        referenceType: 'Journal',
        referenceId: entry._id || new mongoose.Types.ObjectId(),
        accountName: entry.accountName,
        accountType: entry.accountType,
        debit: entry.debit || 0,
        credit: entry.credit || 0,
        balance: entry.debit - entry.credit,
        description: description || 'Journal entry',
        entryDate: new Date(entryDate || Date.now()),
      });
    }

    res.status(201).json({ success: true, message: 'Journal entry created' });
  } catch (error) {
    next(error);
  }
};
