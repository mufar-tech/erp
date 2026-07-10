const Category = require('../models/Category');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');

exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ companyId: req.companyId }).sort({ name: 1 });
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

exports.getCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!category) throw new AppError('Category not found', 404);
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const category = await Category.create({ ...req.body, companyId: req.companyId });
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!category) throw new AppError('Category not found', 404);
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const productsCount = await Product.countDocuments({ categoryId: req.params.id, companyId: req.companyId });
    if (productsCount > 0) throw new AppError('Cannot delete category with associated products', 400);

    const category = await Category.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!category) throw new AppError('Category not found', 404);
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
};
