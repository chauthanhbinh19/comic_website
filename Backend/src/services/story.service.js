const { storyRepository, chapterRepository } = require('../repositories');

class StoryService {
  async getAllStories(query) {
    return await storyRepository.findAll(query);
  }

  async getStoryDetail(slug) {
    const story = await storyRepository.findBySlug(slug);
    if (!story) throw new Error('Không tìm thấy truyện!');
    await storyRepository.incrementView(story.id);
    return story;
  }

  async createStory(data, categoryIds, uploaderId) {
    return await storyRepository.create({ ...data, uploaderId }, categoryIds);
  }

  async updateStory(id, data, categoryIds) {
    return await storyRepository.update(id, data, categoryIds);
  }

  async deleteStory(id) {
    return await storyRepository.delete(id);
  }
}

module.exports = new StoryService();