const router = require('express').Router();
const aiController = require('../controllers/ai');
const { authenticate } = require('../middleware/auth');

router.post('/query', authenticate, aiController.query);

module.exports = router;
