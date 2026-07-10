const router = require('express').Router();
const userController = require('../controllers/users');
const { authenticate, authorize } = require('../middleware/auth');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);
router.use(authorize('super_admin', 'admin'));

router.get('/', userController.getUsers);
router.get('/:id', userController.getUser);
router.post('/', auditLogger('Created User', 'users'), userController.createUser);
router.put('/:id', auditLogger('Updated User', 'users'), userController.updateUser);
router.delete('/:id', auditLogger('Deleted User', 'users'), userController.deleteUser);

module.exports = router;
