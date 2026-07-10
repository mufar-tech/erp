const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { AppError } = require('../middleware/errorHandler');

exports.getTasks = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, priority, assignedTo } = req.query;
    const filter = { companyId: req.companyId };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Task.countDocuments(filter);
    res.json({ success: true, data: tasks, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, companyId: req.companyId })
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name');
    if (!task) throw new AppError('Task not found', 404);
    res.json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

exports.createTask = async (req, res, next) => {
  try {
    const task = await Task.create({
      ...req.body,
      companyId: req.companyId,
      assignedBy: req.user._id,
    });

    if (task.assignedTo) {
      await Notification.create({
        companyId: req.companyId,
        userId: task.assignedTo,
        type: 'task_due',
        title: 'New Task Assigned',
        message: `You have been assigned: ${task.title}`,
        referenceType: 'Task',
        referenceId: task._id,
      });
    }

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.status === 'completed') updates.completedAt = new Date();

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      updates,
      { new: true, runValidators: true }
    );
    if (!task) throw new AppError('Task not found', 404);
    res.json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!task) throw new AppError('Task not found', 404);
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getProductivityReport = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const match = { companyId: req.companyId };
    if (from || to) {
      match.createdAt = {};
      if (from) match.createdAt.$gte = new Date(from);
      if (to) match.createdAt.$lte = new Date(to);
    }

    const report = await Task.aggregate([
      { $match: match },
      {
        $group: {
          _id: { user: '$assignedTo', status: '$status' },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.user',
          tasks: { $push: { status: '$_id.status', count: '$count' } },
          total: { $sum: '$count' },
        },
      },
    ]);

    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};
