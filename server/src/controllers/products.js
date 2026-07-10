const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { AppError } = require('../middleware/errorHandler');

exports.getProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, categoryId, isActive, lowStock } = req.query;
    const filter = { companyId: req.companyId };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
      ];
    }
    if (categoryId) filter.categoryId = categoryId;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (lowStock === 'true') filter.$expr = { $lte: ['$stock', '$lowStockAlert'] };

    const products = await Product.find(filter).populate('categoryId', 'name').sort({ name: 1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Product.countDocuments(filter);

    res.json({ success: true, data: products, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, companyId: req.companyId }).populate('categoryId', 'name');
    if (!product) throw new AppError('Product not found', 404);

    const stockMovements = await StockMovement.find({ productId: product._id, companyId: req.companyId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ success: true, data: { ...product.toObject(), stockMovements } });
  } catch (error) {
    next(error);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create({ ...req.body, companyId: req.companyId });

    if (product.stock > 0) {
      await StockMovement.create({
        companyId: req.companyId,
        productId: product._id,
        productName: product.name,
        type: 'adjustment_in',
        quantity: product.stock,
        previousStock: 0,
        newStock: product.stock,
        notes: 'Opening stock',
      });
    }

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) throw new AppError('Product not found', 404);
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!product) throw new AppError('Product not found', 404);
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.adjustStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity, type, notes } = req.body;

    const product = await Product.findOne({ _id: id, companyId: req.companyId });
    if (!product) throw new AppError('Product not found', 404);

    const previousStock = product.stock;
    let newStock = previousStock;

    if (type === 'in') {
      newStock = previousStock + Math.abs(quantity);
    } else if (type === 'out') {
      newStock = Math.max(0, previousStock - Math.abs(quantity));
      if (newStock === 0 && previousStock < Math.abs(quantity)) {
        throw new AppError('Insufficient stock', 400);
      }
    } else {
      newStock = Math.max(0, quantity);
    }

    product.stock = newStock;
    await product.save();

    await StockMovement.create({
      companyId: req.companyId,
      productId: product._id,
      productName: product.name,
      type: type === 'in' ? 'adjustment_in' : 'adjustment_out',
      quantity: Math.abs(quantity),
      previousStock,
      newStock,
      referenceType: 'adjustment',
      notes: notes || 'Stock adjustment',
    });

    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

exports.getStockMovements = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, productId, type } = req.query;
    const filter = { companyId: req.companyId };
    if (productId) filter.productId = productId;
    if (type) filter.type = type;

    const movements = await StockMovement.find(filter)
      .populate('productId', 'name sku')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await StockMovement.countDocuments(filter);
    res.json({ success: true, data: movements, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};
