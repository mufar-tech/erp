const mongoose = require('mongoose');

const purchaseItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  description: String,
  hsnCode: String,
  quantity: { type: Number, required: true },
  unit: String,
  price: { type: Number, required: true },
  discountPercent: { type: Number, default: 0 },
  discountAmount: { type: Number, default: 0 },
  taxRate: { type: Number, default: 0 },
  taxAmount: { type: Number, default: 0 },
  total: { type: Number, required: true },
}, { _id: false });

const purchaseSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  purchaseNumber: { type: String, required: true, uppercase: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  supplierName: { type: String, required: true },
  supplierGstin: String,
  invoiceNumber: String,
  purchaseDate: { type: Date, required: true, default: Date.now },
  dueDate: Date,
  items: [purchaseItemSchema],
  subtotal: { type: Number, required: true },
  discountTotal: { type: Number, default: 0 },
  taxTotal: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  amountPaid: { type: Number, default: 0 },
  balanceDue: { type: Number, default: 0 },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'partial', 'paid', 'cancelled'],
    default: 'unpaid',
  },
  paymentMethod: String,
  referenceNumber: String,
  notes: String,
  status: { type: String, enum: ['draft', 'confirmed', 'cancelled'], default: 'confirmed' },
}, { timestamps: true });

purchaseSchema.index({ companyId: 1, purchaseNumber: 1 }, { unique: true });
purchaseSchema.index({ companyId: 1, supplierId: 1 });
purchaseSchema.index({ companyId: 1, purchaseDate: -1 });

module.exports = mongoose.model('Purchase', purchaseSchema);
