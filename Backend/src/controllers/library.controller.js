const libraryService = require('../services/LibraryService');

class LibraryController {
  async getMyLibrary(req, res, next) {
    try {
      const userId = req.user.id; // Lấy từ Middleware Auth Token
      const library = await libraryService.getUserLibrary(userId);
      return res.status(200).json({ success: true, data: library });
    } catch (error) {
      next(error);
    }
  }

  async addToLibrary(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await libraryService.addToLibrary(userId, req.body);
      return res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async removeFromLibrary(req, res, next) {
    try {
      const userId = req.user.id;
      const { storyId } = req.params;
      const result = await libraryService.removeFromLibrary(userId, storyId);
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LibraryController();