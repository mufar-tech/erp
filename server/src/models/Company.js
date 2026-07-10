const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  gstin: { type: String, trim: true, uppercase: true },
  pan: { type: String, trim: true, uppercase: true },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' },
  },
  logo: { type: String },
  website: { type: String },
  fiscalYearStart: { type: String, default: '04-01' },
  timezone: { type: String, default: 'Asia/Kolkata' },
  currency: { type: String, default: '₹' },
  dateFormat: { type: String, default: 'DD/MM/YYYY' },
  isActive: { type: Boolean, default: true },
  subscription: {
    plan: { type: String, enum: ['free', 'basic', 'premium', 'enterprise'], default: 'free' },
    startDate: Date,
    endDate: Date,
    status: { type: String, enum: ['active', 'expired', 'cancelled'], default: 'active' },
  },
}, { timestamps: true });

companySchema.index({ email: 1 });

module.exports = mongoose.model('Company', companySchema);
