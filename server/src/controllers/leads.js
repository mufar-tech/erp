const Lead = require('../models/Lead');
const Customer = require('../models/Customer');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { AppError } = require('../middleware/errorHandler');

exports.getLeads = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, source, assignedTo, search } = req.query;
    const filter = { companyId: req.companyId };
    if (status) filter.status = status;
    if (source) filter.source = source;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const leads = await Lead.find(filter)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Lead.countDocuments(filter);
    res.json({ success: true, data: leads, pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

exports.getLead = async (req, res, next) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, companyId: req.companyId }).populate('assignedTo', 'name email');
    if (!lead) throw new AppError('Lead not found', 404);
    res.json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

exports.createLead = async (req, res, next) => {
  try {
    const lead = await Lead.create({ ...req.body, companyId: req.companyId });

    if (lead.assignedTo) {
      await Notification.create({
        companyId: req.companyId,
        userId: lead.assignedTo,
        type: 'lead_followup',
        title: 'New Lead Assigned',
        message: `Lead: ${lead.name} assigned to you`,
        referenceType: 'Lead',
        referenceId: lead._id,
      });
    }

    res.status(201).json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

exports.updateLead = async (req, res, next) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!lead) throw new AppError('Lead not found', 404);

    if (req.body.status === 'won' && !lead.convertedToCustomer) {
      const customer = await Customer.create({
        companyId: req.companyId,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        notes: `Converted from lead (${lead._id})`,
      });
      lead.convertedToCustomer = customer._id;
      await lead.save();
    }

    res.json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

exports.deleteLead = async (req, res, next) => {
  try {
    const lead = await Lead.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!lead) throw new AppError('Lead not found', 404);
    res.json({ success: true, message: 'Lead deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getPipeline = async (req, res, next) => {
  try {
    const pipeline = await Lead.aggregate([
      { $match: { companyId: req.companyId } },
      { $group: { _id: '$status', count: { $sum: 1 }, totalValue: { $sum: '$dealValue' } } },
    ]);

    const stages = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
    const fullPipeline = stages.map(stage => ({
      stage,
      count: 0,
      totalValue: 0,
      ...pipeline.find(p => p._id === stage),
    }));

    res.json({ success: true, data: fullPipeline });
  } catch (error) {
    next(error);
  }
};

exports.convertLead = async (req, res, next) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!lead) throw new AppError('Lead not found', 404);
    if (lead.convertedToCustomer) throw new AppError('Lead already converted', 400);

    const customer = await Customer.create({
      companyId: req.companyId,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      notes: `Converted from lead on ${new Date().toISOString()}`,
    });

    lead.convertedToCustomer = customer._id;
    lead.status = 'won';
    await lead.save();

    res.json({ success: true, data: { lead, customer } });
  } catch (error) {
    next(error);
  }
};
