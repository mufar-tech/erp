const mongoose = require('mongoose');

const invoiceItemSchema = new mongoose.Schema({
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
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  total: { type: Number, required: true },
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  invoiceNumber: { type: String, required: true, uppercase: true },
  invoiceType: { type: String, enum: ['sales', 'purchase_return', 'credit_note', 'debit_note'], default: 'sales' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  customerGstin: String,
  customerAddress: String,
  invoiceDate: { type: Date, required: true, default: Date.now },
  dueDate: Date,
  items: [invoiceItemSchema],
  subtotal: { type: Number, required: true },
  discountTotal: { type: Number, default: 0 },
  taxTotal: { type: Number, default: 0 },
  cgstTotal: { type: Number, default: 0 },
  sgstTotal: { type: Number, default: 0 },
  igstTotal: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  roundOff: { type: Number, default: 0 },
  amountPaid: { type: Number, default: 0 },
  balanceDue: { type: Number, default: 0 },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'partial', 'paid', 'cancelled'],
    default: 'unpaid',
  },
  paymentMethod: { type: String },
  referenceNumber: String,
  notes: String,
  termsAndConditions: String,
  pdfUrl: String,
  status: { type: String, enum: ['draft', 'confirmed', 'cancelled'], default: 'confirmed' },
}, { timestamps: true });

invoiceSchema.index({ companyId: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ companyId: 1, customerId: 1 });
invoiceSchema.index({ companyId: 1, invoiceDate: -1 });
invoiceSchema.index({ companyId: 1, paymentStatus: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
