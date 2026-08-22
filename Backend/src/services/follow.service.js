const { followRepository } = require('../repositories');

class FollowService {
  async toggleFollow(userId, targetId, targetType) {
    const existing = await followRepository.findOne(userId, targetId, targetType);
    if (existing) {
      await followRepository.delete(userId, targetId, targetType);
      return { isFollowed: false, message: 'Đã hủy theo dõi' };
    }
    await followRepository.create(userId, targetId, targetType);
    return { isFollowed: true, message: 'Theo dõi thành công' };
  }

  async getFollowList(userId, targetType) {
    return await followRepository.getUserFollows(userId, targetType);
  }
}

module.exports = new FollowService();