const { storyService } = require('../services');

class StoryController {
  async getAll(req, res, next) {
    try {
      const result = await storyService.getAllStories(req.query);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async getDetail(req, res, next) {
    try {
      const { slug } = req.params;
      const story = await storyService.getStoryDetail(slug);
      res.status(200).json({ success: true, data: story });
    } catch (error) {
      res.status(404).json({ success: false, message: error.message });
    }
  }

  async create(req, res, next) {
    try {
      const { categoryIds, ...storyData } = req.body;
      const uploaderId = req.user.id;
      const story = await storyService.createStory(storyData, categoryIds, uploaderId);
      res.status(201).json({ success: true, message: 'Tạo truyện thành công!', data: story });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { categoryIds, ...storyData } = req.body;
      const story = await storyService.updateStory(id, storyData, categoryIds);
      res.status(200).json({ success: true, message: 'Cập nhật truyện thành công!', data: story });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const { id } = req.params;
      await storyService.deleteStory(id);
      res.status(200).json({ success: true, message: 'Xóa truyện thành công!' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new StoryController();