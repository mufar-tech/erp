const router = require('express').Router();
const leadController = require('../controllers/leads');
const { authenticate } = require('../middleware/auth');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', leadController.getLeads);
router.get('/pipeline', leadController.getPipeline);
router.get('/:id', leadController.getLead);
router.post('/', auditLogger('Created Lead', 'leads'), leadController.createLead);
router.put('/:id', auditLogger('Updated Lead', 'leads'), leadController.updateLead);
router.delete('/:id', auditLogger('Deleted Lead', 'leads'), leadController.deleteLead);
router.post('/:id/convert', auditLogger('Converted Lead', 'leads'), leadController.convertLead);

module.exports = router;
