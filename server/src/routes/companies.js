const router = require('express').Router();
const companyController = require('../controllers/companies');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('super_admin'));

router.get('/', companyController.getAllCompanies);
router.put('/:id/toggle-status', companyController.toggleCompanyStatus);
router.put('/:id/reactivate-users', companyController.reactivateUsers);
router.put('/:id/subscription', companyController.updateSubscription);
router.get('/:id/stats', companyController.getCompanyStats);
router.delete('/:id', companyController.deleteCompany);

module.exports = router;
