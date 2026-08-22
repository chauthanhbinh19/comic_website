const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticate, authorizeAdmin } = require('../middlewares/auth.middleware');

// Áp dụng Middleware bảo mật cho toàn bộ Route Admin
router.use(authenticate, authorizeAdmin);

router.get('/stats', adminController.getStats);
router.get('/revenue', adminController.getRevenueChart);
router.get('/top-stories', adminController.getTopStories);
router.get('/users', adminController.getUsers);
router.put('/users/:id', adminController.updateUserStatus);
router.get('/stories', adminController.getStories);
router.get('/comments', adminController.getComments);
router.delete('/comments/:id', adminController.deleteComment);
router.get('/transactions', adminController.getTransactions);

module.exports = router;