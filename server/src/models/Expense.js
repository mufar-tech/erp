const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  category: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  amount: { type: Number, required: true },
  expenseDate: { type: Date, required: true, default: Date.now },
  paymentMethod: { type: String, enum: ['cash', 'bank', 'card', 'upi', 'other'], default: 'cash' },
  referenceNumber: String,
  billImage: String,
  paidTo: String,
  notes: String,
  isRecurring: { type: Boolean, default: false },
  recurringInterval: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'] },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
}, { timestamps: true });

expenseSchema.index({ companyId: 1, expenseDate: -1 });
expenseSchema.index({ companyId: 1, category: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
