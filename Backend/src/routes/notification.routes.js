const express = require('express');
const router = express.Router();
const { notificationController } = require('../controllers');
const { authMiddleware } = require('../middlewares/auth.middleware');

// router.use(authMiddleware);

router.get('/', notificationController.getNotifications);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', notificationController.markRead);

module.exports = router;