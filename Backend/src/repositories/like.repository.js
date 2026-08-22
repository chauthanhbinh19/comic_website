const { Like, Story } = require('../models');

class LikeRepository {
  async findOne(userId, storyId) {
    return await Like.findOne({ where: { userId, storyId } });
  }

  async create(userId, storyId) {
    return await Like.create({ userId, storyId });
  }

  async delete(userId, storyId) {
    return await Like.destroy({ where: { userId, storyId } });
  }

  async countByStory(storyId) {
    return await Like.count({ where: { storyId } });
  }

  async getUserLikedStories(userId) {
    return await Like.findAll({
      where: { userId },
      include: [{ model: Story, as: 'story', attributes: ['id', 'title', 'slug', 'coverImage'] }],
      order: [['createdAt', 'DESC']],
    });
  }
}

module.exports = new LikeRepository();