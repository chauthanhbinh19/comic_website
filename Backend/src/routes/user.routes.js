const express = require('express');
const router = express.Router();
const { userController } = require('../controllers');
const { authenticate } = require('../middlewares/auth.middleware');

router.get('/profile', authenticate, userController.getProfile);
router.put('/profile', authenticate, userController.updateProfile);
router.get('/bookmarks', authenticate, userController.getBookmarks);
router.post('/bookmarks/toggle', authenticate, userController.toggleBookmark);

module.exports = router;