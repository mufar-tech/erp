const router = require('express').Router();
const invoiceController = require('../controllers/invoices');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createInvoiceSchema } = require('../validators/invoice');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', invoiceController.getInvoices);
router.get('/:id', invoiceController.getInvoice);
router.get('/:id/pdf', invoiceController.generatePDF);
router.post('/', validate(createInvoiceSchema), auditLogger('Created Invoice', 'invoices'), invoiceController.createInvoice);
router.put('/:id', auditLogger('Updated Invoice', 'invoices'), invoiceController.updateInvoice);
router.delete('/:id', auditLogger('Deleted Invoice', 'invoices'), invoiceController.deleteInvoice);

module.exports = router;
