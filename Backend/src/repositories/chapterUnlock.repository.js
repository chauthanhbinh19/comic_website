const { ChapterUnlock } = require('../models');

class ChapterUnlockRepository {
  async find(userId, chapterId, transaction = null) {
    return ChapterUnlock.findOne({ where: { userId, chapterId }, transaction });
  }

  async create(data, transaction = null) {
    return ChapterUnlock.create(data, { transaction });
  }

  async findByUser(userId, { page = 1, limit = 20 } = {}) {
    return ChapterUnlock.findAndCountAll({
      where: { userId },
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
      order: [['unlockedAt', 'DESC']],
    });
  }
}

module.exports = new ChapterUnlockRepository();