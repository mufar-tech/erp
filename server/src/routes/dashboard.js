const router = require('express').Router();
const dashboardController = require('../controllers/dashboard');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, dashboardController.getDashboard);

module.exports = router;
