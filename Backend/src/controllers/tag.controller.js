const { tagService } = require('../services');

class TagController {
  async getTags(req, res, next) {
    try {
      const tags = await tagService.getAllTags();
      return res.status(200).json({ success: true, data: tags });
    } catch (error) {
      next(error);
    }
  }

  async createTag(req, res, next) {
    try {
      const tag = await tagService.createTag(req.body);
      return res.status(201).json({ success: true, data: tag });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TagController();