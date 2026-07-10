const router = require('express').Router();
const taskController = require('../controllers/tasks');
const { authenticate } = require('../middleware/auth');
const { auditLogger } = require('../middleware/auditLog');

router.use(authenticate);

router.get('/', taskController.getTasks);
router.get('/productivity', taskController.getProductivityReport);
router.get('/:id', taskController.getTask);
router.post('/', auditLogger('Created Task', 'tasks'), taskController.createTask);
router.put('/:id', auditLogger('Updated Task', 'tasks'), taskController.updateTask);
router.delete('/:id', auditLogger('Deleted Task', 'tasks'), taskController.deleteTask);

module.exports = router;
