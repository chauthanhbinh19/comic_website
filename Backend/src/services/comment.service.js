const { commentRepository } = require('../repositories');

class CommentService {
  async getCommentsByStory(storyId, query) {
    return await commentRepository.findByStory(storyId, query);
  }

  async addComment(userId, { storyId, chapterId, content }) {
    if (!content || !content.trim()) throw new Error('Nội dung bình luận không được trống!');
    return await commentRepository.create({ userId, storyId, chapterId, content });
  }

  async deleteComment(commentId, userId) {
    return await commentRepository.delete(commentId, userId);
  }
}

module.exports = new CommentService();