const express = require('express');
const router = express.Router();
const { chapterController } = require('../controllers');
const { optionalAuth, authenticate, authorizeAdmin } = require('../middlewares/auth.middleware');

router.get('/:storyId/:chapterNumber', optionalAuth, chapterController.getContent);
router.post('/:chapterId/unlock', authenticate, chapterController.unlock);
router.post('/', authenticate, authorizeAdmin, chapterController.create);

module.exports = router;