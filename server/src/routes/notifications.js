const router = require('express').Router();
const notificationController = require('../controllers/notifications');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', notificationController.getNotifications);
router.post('/:id/read', notificationController.markAsRead);
router.post('/read-all', notificationController.markAllAsRead);
router.delete('/:id', notificationController.deleteNotification);
router.post('/check-low-stock', notificationController.checkLowStock);

module.exports = router;
