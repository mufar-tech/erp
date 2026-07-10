const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  name: String,
  sku: { type: String, unique: true, sparse: true, uppercase: true },
  price: Number,
  costPrice: Number,
  stock: { type: Number, default: 0 },
  attributes: mongoose.Schema.Types.Mixed,
});

const productSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  sku: { type: String, uppercase: true, trim: true },
  barcode: { type: String, trim: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  brand: { type: String, trim: true },
  unit: { type: String, trim: true, default: 'pcs' },
  price: { type: Number, required: true },
  costPrice: { type: Number, default: 0 },
  wholesalePrice: { type: Number },
  mrp: { type: Number },
  taxRate: { type: Number, default: 0 },
  hsnCode: { type: String, trim: true },
  stock: { type: Number, default: 0 },
  lowStockAlert: { type: Number, default: 5 },
  images: [String],
  variants: [variantSchema],
  hasVariants: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.index({ companyId: 1, name: 1 });
productSchema.index({ companyId: 1, sku: 1 });
productSchema.index({ companyId: 1, barcode: 1 });
productSchema.index({ companyId: 1, categoryId: 1 });
productSchema.index({ companyId: 1, stock: 1 });

module.exports = mongoose.model('Product', productSchema);
