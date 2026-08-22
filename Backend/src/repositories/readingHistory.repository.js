const { ReadingHistory, Story, Chapter } = require('../models');

class ReadingHistoryRepository {
  // Cập nhật hoặc Tạo mới lịch sử đọc (Upsert)
  async saveOrUpdateHistory(userId, storyId, chapterId) {
    const [history, created] = await ReadingHistory.findOrCreate({
      where: { userId, storyId },
      defaults: { lastReadChapterId: chapterId },
    });

    if (!created) {
      history.lastReadChapterId = chapterId;
      await history.save();
    }

    return history;
  }

  // Lấy danh sách lịch sử đọc phân trang
  async getUserHistory(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    return await ReadingHistory.findAndCountAll({
      where: { userId },
      include: [
        {
          model: Story,
          as: 'story',
          attributes: ['id', 'title', 'slug', 'coverImage', 'authorName'],
        },
        {
          model: Chapter,
          as: 'lastReadChapter',
          attributes: ['id', 'chapterNumber', 'title', 'slug'],
        },
      ],
      order: [['updatedAt', 'DESC']],
      limit,
      offset,
    });
  }

  // Xóa 1 truyện khỏi lịch sử
  async deleteHistoryItem(userId, storyId) {
    return await ReadingHistory.destroy({
      where: { userId, storyId },
    });
  }

  // Xóa toàn bộ lịch sử đọc
  async clearUserHistory(userId) {
    return await ReadingHistory.destroy({
      where: { userId },
    });
  }
}

module.exports = new ReadingHistoryRepository();