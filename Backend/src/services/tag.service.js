const { tagRepository } = require('../repositories');

class TagService {
  async getAllTags() {
    return await tagRepository.findAll();
  }

  async createTag(data) {
    return await tagRepository.create(data);
  }
}

module.exports = new TagService();