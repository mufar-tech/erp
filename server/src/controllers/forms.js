const Form = require('../models/Form');
const Lead = require('../models/Lead');
const { AppError } = require('../middleware/errorHandler');
const crypto = require('crypto');

exports.getForms = async (req, res, next) => {
  try {
    const forms = await Form.find({ companyId: req.companyId }).sort({ createdAt: -1 });
    res.json({ success: true, data: forms });
  } catch (error) {
    next(error);
  }
};

exports.getForm = async (req, res, next) => {
  try {
    const form = await Form.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!form) throw new AppError('Form not found', 404);
    res.json({ success: true, data: form });
  } catch (error) {
    next(error);
  }
};

exports.getPublicForm = async (req, res, next) => {
  try {
    const form = await Form.findOne({ publicUrl: req.params.url, isPublic: true, isActive: true });
    if (!form) throw new AppError('Form not found or not public', 404);
    res.json({ success: true, data: { title: form.title, description: form.description, fields: form.fields, submitButtonText: form.submitButtonText } });
  } catch (error) {
    next(error);
  }
};

exports.createForm = async (req, res, next) => {
  try {
    const publicUrl = crypto.randomBytes(8).toString('hex');
    const form = await Form.create({
      ...req.body,
      companyId: req.companyId,
      publicUrl,
    });
    res.status(201).json({ success: true, data: form });
  } catch (error) {
    next(error);
  }
};

exports.updateForm = async (req, res, next) => {
  try {
    const form = await Form.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!form) throw new AppError('Form not found', 404);
    res.json({ success: true, data: form });
  } catch (error) {
    next(error);
  }
};

exports.deleteForm = async (req, res, next) => {
  try {
    const form = await Form.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    if (!form) throw new AppError('Form not found', 404);
    res.json({ success: true, message: 'Form deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.submitFormResponse = async (req, res, next) => {
  try {
    const form = await Form.findOne({ publicUrl: req.params.url, isPublic: true, isActive: true });
    if (!form) throw new AppError('Form not found or not public', 404);

    form.responses.push(req.body);
    form.responseCount += 1;
    await form.save();

    if (form.createLeadOnSubmit) {
      const name = req.body.name || req.body.Name || req.body.fullName || req.body.FullName || 'Form Submission';
      const email = req.body.email || req.body.Email;
      const phone = req.body.phone || req.body.Phone;

      await Lead.create({
        companyId: form.companyId,
        name,
        email,
        phone,
        source: 'form',
        notes: `Submitted via form: ${form.title}`,
      });
    }

    res.json({ success: true, message: form.successMessage || 'Form submitted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getFormResponses = async (req, res, next) => {
  try {
    const form = await Form.findOne({ _id: req.params.id, companyId: req.companyId });
    if (!form) throw new AppError('Form not found', 404);
    res.json({ success: true, data: form.responses });
  } catch (error) {
    next(error);
  }
};
