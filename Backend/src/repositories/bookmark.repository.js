const { Bookmark, Story, Chapter } = require('../models');

class BookmarkRepository {
  async toggleBookmark(userId, storyId) {
    const bookmark = await Bookmark.findOne({ where: { userId, storyId } });
    if (bookmark) {
      await bookmark.destroy();
      return { bookmarked: false };
    }
    await Bookmark.create({ userId, storyId });
    return { bookmarked: true };
  }

  async updateLastRead(userId, storyId, lastReadChapterId) {
    return await Bookmark.upsert({ userId, storyId, lastReadChapterId });
  }

  async getUserBookmarks(userId) {
    return await Bookmark.findAll({
      where: { userId },
      include: [{ model: Story, as: 'story' }],
    });
  }
}

module.exports = new BookmarkRepository();