const router = require('express').Router();
const gstController = require('../controllers/gst');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/gstr1', gstController.getGSTR1);
router.get('/gstr2', gstController.getGSTR2);
router.get('/hsn-summary', gstController.getHSNSummary);
router.get('/export/gstr1', gstController.exportGSTR1);

module.exports = router;
