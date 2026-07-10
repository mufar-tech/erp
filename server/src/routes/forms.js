const router = require('express').Router();
const formController = require('../controllers/forms');
const { authenticate } = require('../middleware/auth');

router.get('/public/:url', formController.getPublicForm);
router.post('/public/:url/submit', formController.submitFormResponse);

router.use(authenticate);

router.get('/', formController.getForms);
router.get('/:id', formController.getForm);
router.get('/:id/responses', formController.getFormResponses);
router.post('/', formController.createForm);
router.put('/:id', formController.updateForm);
router.delete('/:id', formController.deleteForm);

module.exports = router;
