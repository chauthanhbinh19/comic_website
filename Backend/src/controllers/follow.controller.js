const { followService } = require('../services');

class FollowController {
  async toggleFollow(req, res, next) {
    try {
      const userId = req.user.id;
      const { targetId, targetType } = req.body;
      const result = await followService.toggleFollow(userId, targetId, targetType);
      return res.status(200).json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  async getMyFollows(req, res, next) {
    try {
      const userId = req.user.id;
      const { targetType } = req.query;
      const data = await followService.getFollowList(userId, targetType);
      return res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  }
}

module.exports = new FollowController();