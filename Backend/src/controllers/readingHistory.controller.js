const { readingHistoryService } = require('../services');

class ReadingHistoryController {
  // [POST] /api/reading-history
  async recordHistory(req, res, next) {
    try {
      const userId = req.user.id; // Lấy từ auth middleware
      const { storyId, chapterId } = req.body;

      const history = await readingHistoryService.recordReadHistory(userId, storyId, chapterId);
      return res.status(200).json({
        success: true,
        message: 'Đã lưu lịch sử đọc',
        data: history,
      });
    } catch (error) {
      next(error);
    }
  }

  // [GET] /api/reading-history
  async getHistoryList(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10 } = req.query;

      const result = await readingHistoryService.getUserHistoryList(userId, page, limit);
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // [DELETE] /api/reading-history/:storyId
  async deleteItem(req, res, next) {
    try {
      const userId = req.user.id;
      const { storyId } = req.params;

      await readingHistoryService.removeHistory(userId, storyId);
      return res.status(200).json({
        success: true,
        message: 'Đã xóa khỏi lịch sử đọc',
      });
    } catch (error) {
      next(error);
    }
  }

  // [DELETE] /api/reading-history
  async clearAll(req, res, next) {
    try {
      const userId = req.user.id;

      await readingHistoryService.clearAllHistory(userId);
      return res.status(200).json({
        success: true,
        message: 'Đã dọn dẹp toàn bộ lịch sử đọc',
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReadingHistoryController();