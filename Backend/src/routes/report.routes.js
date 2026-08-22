const express = require('express');
const router = express.Router();
const { reportController } = require('../controllers');
const { authMiddleware } = require('../middlewares/auth.middleware');

// router.use(authMiddleware);

// User gửi báo cáo
router.post('/', reportController.createReport);

// Admin quản lý báo cáo
router.get('/admin', reportController.getReports);
router.patch('/admin/:id', reportController.handleReport);

module.exports = router;