const Purchase = require('../models/Purchase');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const Ledger = require('../models/Ledger');
const StockMovement = require('../models/StockMovement');
const { generateInvoiceNumber } = require('../utils/helpers');
const { AppError } = require('../middleware/errorHandler');
const { searchFilter } = require('../utils/search');

exports.getPurchases = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, supplierId, paymentStatus, from, to } = req.query;
    const filter = { companyId: req.companyId };
    if (search) Object.assign(filter, searchFilter(['purchaseNumber'], search));
    if (supplierId) filter.supplierId = supplierId;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (from || to) {
      filter.purchaseDate = {};
      if (from) filter.purchaseDate.$gte = new Date(from);
      if (to) filter.purchaseDate.$lte = new Date(to);
    }

    const purchases = await Purchase.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Purchase.countDocuments(filter);
    res.json({ success: true, data: purchases, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getPurchase = async (req, res, next) => {
  try {
    const purchase = await Purchase.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!purchase) throw new AppError('Purchase not found', 404);
    res.json({ success: true, data: purchase });
  } catch (error) {
    next(error);
  }
};

exports.createPurchase = async (req, res, next) => {
  try {
    const { supplierId, items, ...data } = req.body;

    const supplier = await Supplier.findOne({ _id: supplierId, companyId: req.companyId });
    if (!supplier) throw new AppError('Supplier not found', 404);

    const purchaseNumber = await generateInvoiceNumber(Purchase, req.companyId, 'PUR');

    let subtotal = 0, discountTotal = 0, taxTotal = 0;

    const processedItems = await Promise.all(items.map(async (item) => {
      const product = await Product.findOne({ _id: item.productId, companyId: req.companyId });
      if (!product) throw new AppError(`Product ${item.productId} not found`, 404);

      const itemTotal = item.quantity * item.price;
      const itemDiscount = (itemTotal * (item.discountPercent || 0)) / 100;
      const taxAmount = ((itemTotal - itemDiscount) * (item.taxRate || 0)) / 100;
      const finalTotal = itemTotal - itemDiscount + taxAmount;

      subtotal += itemTotal;
      discountTotal += itemDiscount;
      taxTotal += taxAmount;

      return {
        productId: product._id,
        productName: product.name,
        hsnCode: product.hsnCode,
        unit: product.unit,
        quantity: item.quantity,
        price: item.price,
        discountPercent: item.discountPercent || 0,
        discountAmount: itemDiscount,
        taxRate: item.taxRate || 0,
        taxAmount,
        total: finalTotal,
      };
    }));

    const grandTotal = subtotal - discountTotal + taxTotal;

    const purchase = await Purchase.create({
      ...data,
      companyId: req.companyId,
      purchaseNumber,
      supplierId: supplier._id,
      supplierName: supplier.name,
      supplierGstin: supplier.gstin,
      items: processedItems,
      subtotal,
      discountTotal,
      taxTotal,
      grandTotal,
      balanceDue: grandTotal,
    });

    for (const item of processedItems) {
      const product = await Product.findById(item.productId);
      if (product) {
        const prevStock = product.stock;
        product.stock += item.quantity;
        product.costPrice = item.price;
        await product.save();

        await StockMovement.create({
          companyId: req.companyId,
          productId: product._id,
          productName: product.name,
          type: 'purchase_in',
          quantity: item.quantity,
          previousStock: prevStock,
          newStock: product.stock,
          referenceType: 'purchase',
          referenceId: purchase._id,
        });
      }
    }

    supplier.totalPurchases += grandTotal;
    supplier.balance += grandTotal;
    supplier.lastPurchaseDate = new Date();
    await supplier.save();

    const supplierBalance = await Ledger.findOne({
      companyId: req.companyId,
      supplierId: supplier._id,
    }).sort({ entryDate: -1 });

    await Ledger.create({
      companyId: req.companyId,
      entryType: 'purchase',
      referenceType: 'Purchase',
      referenceId: purchase._id,
      accountName: supplier.name,
      accountType: 'supplier',
      supplierId: supplier._id,
      debit: 0,
      credit: grandTotal,
      balance: (supplierBalance?.balance || 0) + grandTotal,
      description: `Purchase ${purchaseNumber}`,
      entryDate: new Date(),
    });

    res.status(201).json({ success: true, data: purchase });
  } catch (error) {
    next(error);
  }
};

exports.updatePurchase = async (req, res, next) => {
  try {
    const purchase = await Purchase.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!purchase) throw new AppError('Purchase not found', 404);
    res.json({ success: true, data: purchase });
  } catch (error) {
    next(error);
  }
};

exports.deletePurchase = async (req, res, next) => {
  try {
    const purchase = await Purchase.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      { status: 'cancelled' },
      { new: true }
    );
    if (!purchase) throw new AppError('Purchase not found', 404);

    for (const item of purchase.items) {
      const product = await Product.findById(item.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - item.quantity);
        await product.save();
      }
    }

    res.json({ success: true, message: 'Purchase cancelled successfully' });
  } catch (error) {
    next(error);
  }
};
