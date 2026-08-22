const { Comment, User } = require('../models');

class CommentRepository {
  async create(data) {
    return await Comment.create(data);
  }

  async findByStory(storyId, { page = 1, limit = 10 }) {
    const offset = (page - 1) * limit;
    return await Comment.findAndCountAll({
      where: { storyId, chapterId: null },
      include: [{ model: User, attributes: ['id', 'username', 'avatar'] }],
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });
  }

  async delete(id, userId) {
    return await Comment.destroy({ where: { id, userId } });
  }

  async findAllForAdmin({ page = 1, limit = 20, search } = {}) {
    const offset = (Number(page) - 1) * Number(limit);
    const where = search ? { content: { [require('sequelize').Op.iLike]: `%${search}%` } } : {};
    const result = await Comment.findAndCountAll({
      where,
      include: [{ model: User, attributes: ['id', 'username', 'email'] }],
      limit: Number(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });
    return { totalItems: result.count, comments: result.rows, totalPages: Math.ceil(result.count / limit), currentPage: Number(page) };
  }

  async deleteById(id) {
    return await Comment.destroy({ where: { id } });
  }
}

module.exports = new CommentRepository();