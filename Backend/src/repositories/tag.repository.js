const { Tag, Story } = require('../models');

class TagRepository {
  async findAll() {
    return await Tag.findAll({ order: [['name', 'ASC']] });
  }

  async findById(id) {
    return await Tag.findByPk(id, {
      include: [{ model: Story, as: 'stories', attributes: ['id', 'title', 'slug', 'coverImage'] }],
    });
  }

  async create(data) {
    return await Tag.create(data);
  }
}

module.exports = new TagRepository();