const { Library, Story, Chapter } = require('../models');

class LibraryRepository {
  async findByUser(userId) {
    return await Library.findAll({
      where: { user_id: userId },
      include: [
        {
          model: Story,
          as: 'story',
          attributes: ['id', 'title', 'slug', 'cover_image', 'total_chapters'],
        },
        {
          model: Chapter,
          as: 'lastReadChapter',
          attributes: ['id', 'chapter_number', 'title'],
        },
      ],
      order: [['updated_at', 'DESC']],
    });
  }

  async findOne(userId, storyId) {
    return await Library.findOne({
      where: { user_id: userId, story_id: storyId },
    });
  }

  async create(data) {
    return await Library.create(data);
  }

  async update(id, updateData) {
    return await Library.update(updateData, {
      where: { id },
      returning: true,
    });
  }

  async delete(userId, storyId) {
    return await Library.destroy({
      where: { user_id: userId, story_id: storyId },
    });
  }
}

module.exports = new LibraryRepository();