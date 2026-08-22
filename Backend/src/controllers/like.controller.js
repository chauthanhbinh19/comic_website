const { likeService } = require('../services');

class LikeController {
  async toggleLike(req, res, next) {
    try {
      const userId = req.user.id;
      const { storyId } = req.body;
      const result = await likeService.toggleLike(userId, storyId);
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async getMyLikes(req, res, next) {
    try {
      const userId = req.user.id;
      const likes = await likeService.getUserLikes(userId);
      return res.status(200).json({ success: true, data: likes });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LikeController();