const router = require('express').Router();
const Warehouse = require('../models/Warehouse');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const warehouses = await Warehouse.find({ companyId: req.companyId }).sort({ name: 1 });
    res.json({ success: true, data: warehouses });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const warehouse = await Warehouse.create({ ...req.body, companyId: req.companyId });
    res.status(201).json({ success: true, data: warehouse });
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const warehouse = await Warehouse.findOneAndUpdate(
      { _id: req.params.id, companyId: req.companyId },
      req.body,
      { new: true }
    );
    if (!warehouse) throw new AppError('Warehouse not found', 404);
    res.json({ success: true, data: warehouse });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await Warehouse.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { next(error); }
});

module.exports = router;
