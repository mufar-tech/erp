const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'cancelled'],
    default: 'pending',
  },
  dueDate: Date,
  completedAt: Date,
  category: String,
  relatedTo: {
    type: { type: String, enum: ['lead', 'customer', 'invoice', 'purchase', 'none'] },
    id: mongoose.Schema.Types.ObjectId,
  },
}, { timestamps: true });

taskSchema.index({ companyId: 1, assignedTo: 1 });
taskSchema.index({ companyId: 1, status: 1 });
taskSchema.index({ companyId: 1, dueDate: 1 });

module.exports = mongoose.model('Task', taskSchema);
