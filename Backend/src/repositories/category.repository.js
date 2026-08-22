const { Category } = require('../models');

class CategoryRepository {
  async create(data) {
    return await Category.create(data);
  }

  async findAll() {
    return await Category.findAll({ order: [['name', 'ASC']] });
  }

  async findBySlug(slug) {
    return await Category.findOne({ where: { slug } });
  }

  async findById(id) {
    return await Category.findByPk(id);
  }

  async update(id, data) {
    const category = await Category.findByPk(id);
    if (!category) return null;
    return await category.update(data);
  }

  async delete(id) {
    return await Category.destroy({ where: { id } });
  }
}

module.exports = new CategoryRepository();