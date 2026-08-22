const { categoryRepository } = require('../repositories');

class CategoryService {
  async getAllCategories() {
    return await categoryRepository.findAll();
  }

  async createCategory(data) {
    const existing = await categoryRepository.findBySlug(data.slug);
    if (existing) throw new Error('Thể loại với slug này đã tồn tại!');
    return await categoryRepository.create(data);
  }

  async updateCategory(id, data) {
    return await categoryRepository.update(id, data);
  }

  async deleteCategory(id) {
    return await categoryRepository.delete(id);
  }
}

module.exports = new CategoryService();