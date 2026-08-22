const { userService } = require('../services');

class UserController {
  async getProfile(req, res, next) {
    try {
      const userId = req.user.id; // Lấy từ Middleware Auth
      const user = await userService.getProfile(userId);
      res.status(200).json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const updatedUser = await userService.updateProfile(userId, req.body);
      res.status(200).json({
        success: true,
        message: 'Cập nhật thông tin thành công!',
        data: updatedUser,
      });
    } catch (error) {
      next(error);
    }
  }

  async getBookmarks(req, res, next) {
    try {
      const bookmarks = await userService.getBookmarks(req.user.id);
      res.status(200).json({ success: true, data: bookmarks });
    } catch (error) {
      next(error);
    }
  }

  async toggleBookmark(req, res, next) {
    try {
      const { storyId } = req.body;
      const result = await userService.toggleBookmark(req.user.id, storyId);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();