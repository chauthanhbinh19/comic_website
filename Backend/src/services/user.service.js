const { userRepository, bookmarkRepository } = require('../repositories');

class UserService {
  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new Error('Người dùng không tồn tại!');
    return user;
  }

  async updateProfile(userId, updateData) {
    delete updateData.password; // Không update pass ở đây
    delete updateData.role;
    return await userRepository.update(userId, updateData);
  }

  async getBookmarks(userId) {
    return await bookmarkRepository.getUserBookmarks(userId);
  }

  async toggleBookmark(userId, storyId) {
    return await bookmarkRepository.toggleBookmark(userId, storyId);
  }
}

module.exports = new UserService();