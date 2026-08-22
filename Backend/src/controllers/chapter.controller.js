const { chapterService } = require('../services');

class ChapterController {
  async getContent(req, res, next) {
    try {
      const { storyId, chapterNumber } = req.params;
      const userId = req.user ? req.user.id : null;
      const chapter = await chapterService.getChapterContent(storyId, chapterNumber, userId);
      res.status(200).json({ success: true, data: chapter });
    } catch (error) {
      res.status(403).json({ success: false, message: error.message });
    }
  }

  async create(req, res, next) {
    try {
      const chapter = await chapterService.createChapter(req.body);
      res.status(201).json({ success: true, message: 'Thêm chương mới thành công!', data: chapter });
    } catch (error) {
      next(error);
    }
  }

  async unlock(req, res, next) {
    try {
      const result = await chapterService.unlockChapter(req.user.id, req.params.chapterId);
      res.status(200).json({ success: true, message: result.alreadyUnlocked ? 'Chương đã được mở khóa!' : 'Mở khóa chương thành công!', data: result });
    } catch (error) { next(error); }
  }
}

module.exports = new ChapterController();