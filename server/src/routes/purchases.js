const router = require('express').Router();
const purchaseController = require('../controllers/purchases');
const { authenticate } = require('../middleware/auth');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', purchaseController.getPurchases);
router.get('/:id', purchaseController.getPurchase);
router.post('/', auditLogger('Created Purchase', 'purchases'), purchaseController.createPurchase);
router.put('/:id', auditLogger('Updated Purchase', 'purchases'), purchaseController.updatePurchase);
router.delete('/:id', auditLogger('Deleted Purchase', 'purchases'), purchaseController.deletePurchase);

module.exports = router;
