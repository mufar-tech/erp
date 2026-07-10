const router = require('express').Router();
const ledgerController = require('../controllers/ledgers');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', ledgerController.getLedgerEntries);
router.get('/trial-balance', ledgerController.getTrialBalance);
router.get('/profit-loss', ledgerController.getProfitAndLoss);
router.get('/balance-sheet', ledgerController.getBalanceSheet);
router.post('/journal', ledgerController.createJournalEntry);

module.exports = router;
