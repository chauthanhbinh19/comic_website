const { likeRepository } = require('../repositories');

class LikeService {
  // Toggle Like: Nếu đã Like thì Un-like, chưa Like thì Thích
  async toggleLike(userId, storyId) {
    const existing = await likeRepository.findOne(userId, storyId);

    if (existing) {
      await likeRepository.delete(userId, storyId);
      const count = await likeRepository.countByStory(storyId);
      return { isLiked: false, totalLikes: count, message: 'Đã bỏ thích truyện' };
    }

    await likeRepository.create(userId, storyId);
    const count = await likeRepository.countByStory(storyId);
    return { isLiked: true, totalLikes: count, message: 'Đã thích truyện' };
  }

  async getUserLikes(userId) {
    return await likeRepository.getUserLikedStories(userId);
  }
}

module.exports = new LikeService();