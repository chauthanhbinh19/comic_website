const { Story, Category, User, Chapter } = require('../models');
const { Op } = require('sequelize');

class StoryRepository {
  async create(data, categoryIds = []) {
    const story = await Story.create(data);
    if (categoryIds.length > 0) {
      await story.setCategories(categoryIds);
    }
    return story;
  }

  async findBySlug(slug) {
    return await Story.findOne({
      where: { slug },
      include: [
        { model: Category, as: 'categories', through: { attributes: [] } },
        { model: User, as: 'uploader', attributes: ['id', 'username', 'avatar'] },
      ],
    });
  }

  async findAll({ page = 1, limit = 10, search, categoryId, status, sortBy = 'createdAt', sortOrder = 'DESC' }) {
    const offset = (page - 1) * limit;
    const where = {};

    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { authorName: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (status) where.status = status;

    const include = [
      { model: Category, as: 'categories', through: { attributes: [] } },
    ];

    if (categoryId) {
      include[0].where = { id: categoryId };
    }

    const { count, rows } = await Story.findAndCountAll({
      where,
      include,
      limit,
      offset,
      order: [[sortBy, sortOrder]],
      distinct: true,
    });

    return { totalItems: count, stories: rows, totalPages: Math.ceil(count / limit), currentPage: page };
  }

  async incrementView(id) {
    return await Story.increment('viewCount', { by: 1, where: { id } });
  }

  async update(id, data, categoryIds) {
    const story = await Story.findByPk(id);
    if (!story) return null;
    await story.update(data);
    if (categoryIds) {
      await story.setCategories(categoryIds);
    }
    return story;
  }

  async delete(id) {
    return await Story.destroy({ where: { id } });
  }
}

module.exports = new StoryRepository();