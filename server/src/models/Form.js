const mongoose = require('mongoose');

const formFieldSchema = new mongoose.Schema({
  type: { type: String, required: true },
  label: { type: String, required: true },
  name: { type: String, required: true },
  placeholder: String,
  required: { type: Boolean, default: false },
  options: [String],
  validation: mongoose.Schema.Types.Mixed,
}, { _id: false });

const formSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  title: { type: String, required: true, trim: true },
  description: String,
  fields: [formFieldSchema],
  isPublic: { type: Boolean, default: false },
  publicUrl: { type: String, unique: true, sparse: true },
  submitButtonText: { type: String, default: 'Submit' },
  successMessage: { type: String, default: 'Form submitted successfully' },
  notifyOnSubmit: { type: Boolean, default: false },
  createLeadOnSubmit: { type: Boolean, default: false },
  responses: [mongoose.Schema.Types.Mixed],
  responseCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

formSchema.index({ companyId: 1 });

module.exports = mongoose.model('Form', formSchema);
