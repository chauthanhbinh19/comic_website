const express = require('express');
const router = express.Router();
const { categoryController } = require('../controllers');
const { authenticate, authorizeAdmin } = require('../middlewares/auth.middleware');

router.get('/', categoryController.getAll);
router.post('/', authenticate, authorizeAdmin, categoryController.create);
router.put('/:id', authenticate, authorizeAdmin, categoryController.update);
router.delete('/:id', authenticate, authorizeAdmin, categoryController.delete);

module.exports = router;