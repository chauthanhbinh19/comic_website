const express = require('express');
const router = express.Router();
const { commentController } = require('../controllers');
const { authenticate } = require('../middlewares/auth.middleware');

router.get('/story/:storyId', commentController.getByStory);
router.post('/', authenticate, commentController.addComment);
router.delete('/:id', authenticate, commentController.deleteComment);

module.exports = router;