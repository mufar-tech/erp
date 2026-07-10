const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  gstin: { type: String, trim: true, uppercase: true },
  pan: { type: String, trim: true },
  billingAddress: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' },
  },
  shippingAddress: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' },
  },
  creditLimit: { type: Number, default: 0 },
  openingBalance: { type: Number, default: 0 },
  balance: { type: Number, default: 0 },
  totalPurchases: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  lastPurchaseDate: Date,
  isActive: { type: Boolean, default: true },
  notes: { type: String },
  tags: [String],
}, { timestamps: true });

customerSchema.index({ companyId: 1, name: 1 });
customerSchema.index({ companyId: 1, phone: 1 });
customerSchema.index({ companyId: 1, email: 1 });

module.exports = mongoose.model('Customer', customerSchema);
