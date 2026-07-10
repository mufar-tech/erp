const router = require('express').Router();
const customerController = require('../controllers/customers');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createCustomerSchema } = require('../validators/customer');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', customerController.getCustomers);
router.get('/:id', customerController.getCustomer);
router.get('/:id/ledger', customerController.getCustomerLedger);
router.get('/:id/statement', customerController.getCustomerStatement);
router.post('/', validate(createCustomerSchema), auditLogger('Created Customer', 'customers'), customerController.createCustomer);
router.put('/:id', auditLogger('Updated Customer', 'customers'), customerController.updateCustomer);
router.delete('/:id', auditLogger('Deleted Customer', 'customers'), customerController.deleteCustomer);

module.exports = router;
