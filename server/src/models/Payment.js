const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  paymentType: { type: String, enum: ['received', 'paid', 'transfer'], required: true },
  referenceType: {
    type: String,
    enum: ['invoice', 'purchase', 'expense', 'direct'],
    required: true,
  },
  referenceId: { type: mongoose.Schema.Types.ObjectId },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  amount: { type: Number, required: true },
  paymentDate: { type: Date, required: true, default: Date.now },
  paymentMethod: { type: String, enum: ['cash', 'bank', 'card', 'upi', 'cheque', 'other'], required: true },
  referenceNumber: String,
  bankName: String,
  chequeNumber: String,
  notes: String,
  status: { type: String, enum: ['pending', 'completed', 'failed', 'cancelled'], default: 'completed' },
}, { timestamps: true });

paymentSchema.index({ companyId: 1, paymentDate: -1 });
paymentSchema.index({ companyId: 1, referenceType: 1, referenceId: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
