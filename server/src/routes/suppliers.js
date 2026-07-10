const router = require('express').Router();
const supplierController = require('../controllers/suppliers');
const { authenticate } = require('../middleware/auth');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', supplierController.getSuppliers);
router.get('/:id', supplierController.getSupplier);
router.get('/:id/ledger', supplierController.getSupplierLedger);
router.post('/', auditLogger('Created Supplier', 'suppliers'), supplierController.createSupplier);
router.put('/:id', auditLogger('Updated Supplier', 'suppliers'), supplierController.updateSupplier);
router.delete('/:id', auditLogger('Deleted Supplier', 'suppliers'), supplierController.deleteSupplier);

module.exports = router;
