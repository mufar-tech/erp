const router = require('express').Router();
const companyController = require('../controllers/companies');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('super_admin'));

router.get('/', companyController.getAllCompanies);

module.exports = router;
