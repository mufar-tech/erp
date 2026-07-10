const Notification = require('../models/Notification');
const Product = require('../models/Product');
const Invoice = require('../models/Invoice');

exports.getNotifications = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, isRead } = req.query;
    const filter = { companyId: req.companyId };
    if (isRead !== undefined) filter.isRead = isRead === 'true';
    if (!req.user || req.user.role !== 'super_admin') {
      filter.$or = [{ userId: req.user?._id }, { isGlobal: true }];
    }

    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({ ...filter, isRead: false });

    res.json({ success: true, data: notifications, unreadCount, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    await Notification.findOneAndUpdate({ _id: id, companyId: req.companyId }, { isRead: true });
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    next(error);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    const filter = { companyId: req.companyId, isRead: false };
    if (req.user) filter.$or = [{ userId: req.user._id }, { isGlobal: true }];
    await Notification.updateMany(filter, { isRead: true });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

exports.deleteNotification = async (req, res, next) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    next(error);
  }
};

exports.checkLowStock = async (req, res, next) => {
  try {
    const lowStockProducts = await Product.find({
      companyId: req.companyId,
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockAlert'] },
    });

    for (const product of lowStockProducts) {
      const existingAlert = await Notification.findOne({
        companyId: req.companyId,
        type: 'low_stock',
        referenceId: product._id,
        isRead: false,
      });

      if (!existingAlert) {
        await Notification.create({
          companyId: req.companyId,
          type: 'low_stock',
          title: 'Low Stock Alert',
          message: `${product.name} has only ${product.stock} units remaining (alert at ${product.lowStockAlert})`,
          referenceType: 'Product',
          referenceId: product._id,
          isGlobal: true,
        });
      }
    }

    res.json({ success: true, data: lowStockProducts.length });
  } catch (error) {
    next(error);
  }
};
