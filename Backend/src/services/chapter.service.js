const { chapterRepository, userRepository, chapterUnlockRepository } = require('../repositories');
const { sequelize } = require('../models');

class ChapterService {
  async getChapterContent(storyId, chapterNumber, userId = null) {
    const chapter = await chapterRepository.findByStoryAndNumber(storyId, chapterNumber);
    if (!chapter) throw new Error('Chương không tồn tại!');

    // Logic kiểm tra chương VIP/Tính phí
    if (chapter.isVipOnly || chapter.priceCoin > 0) {
      if (!userId) throw new Error('Vui lòng đăng nhập để đọc chương này!');
      
      const user = await userRepository.findById(userId);
      if (!user.isVip && chapter.priceCoin > 0) {
        const unlock = await chapterUnlockRepository.find(userId, chapter.id);
        if (!unlock && user.coinBalance < chapter.priceCoin) {
          throw new Error('Số dư Coin không đủ để mở khóa chương!');
        }
      }
    }

    await chapterRepository.incrementView(chapter.id);
    return chapter;
  }

  async createChapter(data) {
    return await chapterRepository.create(data);
  }

  async unlockChapter(userId, chapterId) {
    return sequelize.transaction(async (transaction) => {
      const chapter = await chapterRepository.findById(chapterId);
      if (!chapter) throw new Error('Chương không tồn tại!');
      if (chapter.priceCoin <= 0) return { alreadyUnlocked: true, chapter };
      const existing = await chapterUnlockRepository.find(userId, chapterId, transaction);
      if (existing) return { alreadyUnlocked: true, unlock: existing };
      const user = await userRepository.findById(userId);
      if (!user || user.coinBalance < chapter.priceCoin) throw new Error('Số dư Coin không đủ để mở khóa chương!');
      await user.decrement('coinBalance', { by: chapter.priceCoin, transaction });
      const unlock = await chapterUnlockRepository.create({ userId, chapterId, priceCoin: chapter.priceCoin }, transaction);
      return { alreadyUnlocked: false, unlock };
    });
  }
}

module.exports = new ChapterService();