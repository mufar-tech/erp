const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const { searchFilter } = require('../utils/search');

exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const filter = { companyId: req.companyId };
    if (search) Object.assign(filter, searchFilter(['name'], search));
    if (role) filter.role = role;

    const users = await User.find(filter)
      .select('-password -refreshToken')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: users,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, companyId: req.companyId }).select('-password -refreshToken');
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, permissions } = req.body;
    const user = await User.create({ name, email, password, phone, role, permissions, companyId: req.companyId });
    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.refreshToken;
    res.status(201).json({ success: true, data: userObj });
  } catch (error) {
    next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'role', 'permissions', 'isActive'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      updates,
      { new: true, runValidators: true }
    ).select('-password -refreshToken');

    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};
