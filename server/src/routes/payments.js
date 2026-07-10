const router = require('express').Router();
const paymentController = require('../controllers/payments');
const { authenticate } = require('../middleware/auth');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', paymentController.getPayments);
router.post('/', auditLogger('Created Payment', 'payments'), paymentController.createPayment);
router.delete('/:id', auditLogger('Deleted Payment', 'payments'), paymentController.deletePayment);

module.exports = router;
