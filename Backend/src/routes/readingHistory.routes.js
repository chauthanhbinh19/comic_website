const express = require('express');
const router = express.Router();
const { readingHistoryController } = require('../controllers');
const authMiddleware = require('../middlewares/auth.middleware'); // Middleware xác thực JWT / User Session

// Yêu cầu đăng nhập cho toàn bộ API lịch sử đọc
// router.use(authMiddleware);

// [POST] /api/reading-history - Lưu / Cập nhật lịch sử đọc
router.post('/', readingHistoryController.recordHistory);

// [GET] /api/reading-history - Lấy danh sách lịch sử đọc (có phân trang)
router.get('/', readingHistoryController.getHistoryList);

// [DELETE] /api/reading-history - Xóa sạch toàn bộ lịch sử đọc
router.delete('/', readingHistoryController.clearAll);

// [DELETE] /api/reading-history/:storyId - Xóa 1 truyện khỏi lịch sử đọc
router.delete('/:storyId', readingHistoryController.deleteItem);

module.exports = router;