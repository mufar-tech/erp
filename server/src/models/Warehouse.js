const mongoose = require('mongoose');

const warehouseSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true, trim: true },
  location: { type: String, trim: true },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

warehouseSchema.index({ companyId: 1, name: 1 });

module.exports = mongoose.model('Warehouse', warehouseSchema);
