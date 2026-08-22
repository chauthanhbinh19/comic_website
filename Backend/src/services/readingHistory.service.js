const { readingHistoryRepository } = require('../repositories');

class ReadingHistoryService {
  async recordReadHistory(userId, storyId, chapterId) {
    if (!userId || !storyId || !chapterId) {
      throw new Error('Thiếu thông tin để lưu lịch sử đọc.');
    }
    return await readingHistoryRepository.saveOrUpdateHistory(userId, storyId, chapterId);
  }

  async getUserHistoryList(userId, page, limit) {
    const data = await readingHistoryRepository.getUserHistory(userId, page, limit);
    return {
      totalItems: data.count,
      totalPages: Math.ceil(data.count / limit),
      currentPage: Number(page),
      histories: data.rows,
    };
  }

  async removeHistory(userId, storyId) {
    return await readingHistoryRepository.deleteHistoryItem(userId, storyId);
  }

  async clearAllHistory(userId) {
    return await readingHistoryRepository.clearUserHistory(userId);
  }
}

module.exports = new ReadingHistoryService();