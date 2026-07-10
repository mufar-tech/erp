const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  gstin: { type: String, trim: true, uppercase: true },
  pan: { type: String, trim: true },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' },
  },
  openingBalance: { type: Number, default: 0 },
  balance: { type: Number, default: 0 },
  totalPurchases: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  lastPurchaseDate: Date,
  isActive: { type: Boolean, default: true },
  notes: { type: String },
  tags: [String],
}, { timestamps: true });

supplierSchema.index({ companyId: 1, name: 1 });
supplierSchema.index({ companyId: 1, phone: 1 });

module.exports = mongoose.model('Supplier', supplierSchema);
