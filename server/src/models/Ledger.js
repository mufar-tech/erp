const mongoose = require('mongoose');

const ledgerEntrySchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  entryType: { type: String, enum: ['sales', 'purchase', 'payment_received', 'payment_made', 'expense', 'journal', 'opening'], required: true },
  referenceType: { type: String, required: true },
  referenceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  accountName: { type: String, required: true },
  accountType: { type: String, enum: ['customer', 'supplier', 'cash', 'bank', 'expense', 'income', 'asset', 'liability', 'equity'], required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  debit: { type: Number, default: 0 },
  credit: { type: Number, default: 0 },
  balance: { type: Number, default: 0 },
  description: String,
  entryDate: { type: Date, required: true },
}, { timestamps: true });

ledgerEntrySchema.index({ companyId: 1, entryDate: -1 });
ledgerEntrySchema.index({ companyId: 1, accountType: 1 });
ledgerEntrySchema.index({ companyId: 1, customerId: 1 });
ledgerEntrySchema.index({ companyId: 1, supplierId: 1 });
ledgerEntrySchema.index({ companyId: 1, referenceType: 1, referenceId: 1 });

module.exports = mongoose.model('Ledger', ledgerEntrySchema);
