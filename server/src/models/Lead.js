const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  company: String,
  source: {
    type: String,
    enum: ['website', 'referral', 'social_media', 'walk_in', 'call', 'form', 'other'],
    default: 'other',
  },
  status: {
    type: String,
    enum: ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'],
    default: 'new',
  },
  dealValue: { type: Number, default: 0 },
  probability: { type: Number, default: 0, min: 0, max: 100 },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String,
  followUpDate: Date,
  convertedToCustomer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  tags: [String],
}, { timestamps: true });

leadSchema.index({ companyId: 1, status: 1 });
leadSchema.index({ companyId: 1, assignedTo: 1 });
leadSchema.index({ companyId: 1, followUpDate: 1 });

module.exports = mongoose.model('Lead', leadSchema);
