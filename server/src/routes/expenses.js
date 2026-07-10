const router = require('express').Router();
const expenseController = require('../controllers/expenses');
const { authenticate } = require('../middleware/auth');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', expenseController.getExpenses);
router.get('/categories', expenseController.getExpenseCategories);
router.get('/summary', expenseController.getExpenseSummary);
router.get('/:id', expenseController.getExpense);
router.post('/', auditLogger('Created Expense', 'expenses'), expenseController.createExpense);
router.put('/:id', auditLogger('Updated Expense', 'expenses'), expenseController.updateExpense);
router.delete('/:id', auditLogger('Deleted Expense', 'expenses'), expenseController.deleteExpense);

module.exports = router;
