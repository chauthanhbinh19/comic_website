const { commentService } = require('../services');

class CommentController {
  async getByStory(req, res, next) {
    try {
      const { storyId } = req.params;
      const result = await commentService.getCommentsByStory(storyId, req.query);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async addComment(req, res, next) {
    try {
      const userId = req.user.id;
      const comment = await commentService.addComment(userId, req.body);
      res.status(201).json({ success: true, message: 'Đăng bình luận thành công!', data: comment });
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async deleteComment(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      await commentService.deleteComment(id, userId);
      res.status(200).json({ success: true, message: 'Xóa bình luận thành công!' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CommentController();