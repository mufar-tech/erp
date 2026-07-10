const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    enum: ['low_stock', 'payment_due', 'invoice_due', 'task_due', 'lead_followup', 'subscription', 'gst_reminder', 'general'],
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  referenceType: String,
  referenceId: { type: mongoose.Schema.Types.ObjectId },
  isRead: { type: Boolean, default: false },
  isGlobal: { type: Boolean, default: false },
}, { timestamps: true });

notificationSchema.index({ companyId: 1, userId: 1, isRead: 1 });
notificationSchema.index({ companyId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
