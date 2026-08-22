const express = require('express');
const router = express.Router();
const { storyController } = require('../controllers');
const { authenticate, authorizeAdmin } = require('../middlewares/auth.middleware');

router.get('/', storyController.getAll);
router.get('/:slug', storyController.getDetail);
router.post('/', authenticate, authorizeAdmin, storyController.create);
router.put('/:id', authenticate, authorizeAdmin, storyController.update);
router.delete('/:id', authenticate, authorizeAdmin, storyController.delete);

module.exports = router;