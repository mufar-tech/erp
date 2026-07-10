const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: String,
  warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse' },
  type: {
    type: String,
    enum: ['purchase_in', 'sales_out', 'adjustment_in', 'adjustment_out', 'transfer_in', 'transfer_out', 'return_in', 'return_out'],
    required: true,
  },
  quantity: { type: Number, required: true },
  previousStock: { type: Number, default: 0 },
  newStock: { type: Number, default: 0 },
  referenceType: String,
  referenceId: { type: mongoose.Schema.Types.ObjectId },
  notes: String,
}, { timestamps: true });

stockMovementSchema.index({ companyId: 1, productId: 1 });
stockMovementSchema.index({ companyId: 1, type: 1 });
stockMovementSchema.index({ companyId: 1, createdAt: -1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
