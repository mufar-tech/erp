const router = require('express').Router();
const productController = require('../controllers/products');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createProductSchema } = require('../validators/product');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', productController.getProducts);
router.get('/stock-movements', productController.getStockMovements);
router.get('/:id', productController.getProduct);
router.post('/', validate(createProductSchema), auditLogger('Created Product', 'products'), productController.createProduct);
router.put('/:id', auditLogger('Updated Product', 'products'), productController.updateProduct);
router.delete('/:id', auditLogger('Deleted Product', 'products'), productController.deleteProduct);
router.put('/:id/adjust-stock', auditLogger('Adjusted Stock', 'products'), productController.adjustStock);

module.exports = router;
