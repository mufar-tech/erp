const router = require('express').Router();
const reportController = require('../controllers/reports');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/sales', reportController.getSalesReport);
router.get('/purchases', reportController.getPurchaseReport);
router.get('/stock', reportController.getStockReport);
router.get('/customers', reportController.getCustomerReport);
router.get('/suppliers', reportController.getSupplierReport);
router.get('/tax', reportController.getTaxReport);
router.get('/export/:type', reportController.exportToExcel);

module.exports = router;
