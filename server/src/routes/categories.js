const router = require('express').Router();
const categoryController = require('../controllers/categories');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategory);
router.post('/', categoryController.createCategory);
router.put('/:id', categoryController.updateCategory);
router.delete('/:id', categoryController.deleteCategory);

module.exports = router;
