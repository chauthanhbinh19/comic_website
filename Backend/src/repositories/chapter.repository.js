const { Chapter } = require('../models');

class ChapterRepository {
  async create(data) {
    return await Chapter.create(data);
  }

  async findByStoryAndNumber(storyId, chapterNumber) {
    return await Chapter.findOne({ where: { storyId, chapterNumber } });
  }

  async findByStoryId(storyId) {
    return await Chapter.findAll({
      where: { storyId },
      attributes: ['id', 'chapterNumber', 'title', 'slug', 'isVipOnly', 'priceCoin', 'viewCount', 'createdAt'],
      order: [['chapterNumber', 'ASC']],
    });
  }

  async findById(id) {
    return await Chapter.findByPk(id);
  }

  async incrementView(id) {
    return await Chapter.increment('viewCount', { by: 1, where: { id } });
  }

  async delete(id) {
    return await Chapter.destroy({ where: { id } });
  }
}

module.exports = new ChapterRepository();