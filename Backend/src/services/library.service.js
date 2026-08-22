const libraryRepository = require('../repositories/LibraryRepository');

class LibraryService {
  async getUserLibrary(userId) {
    return await libraryRepository.findByUser(userId);
  }

  async addToLibrary(userId, { story_id, status, last_read_chapter_id }) {
    const existing = await libraryRepository.findOne(userId, story_id);

    if (existing) {
      // Nếu đã có thì cập nhật trạng thái hoặc chương đang đọc
      await libraryRepository.update(existing.id, {
        status: status || existing.status,
        last_read_chapter_id: last_read_chapter_id || existing.last_read_chapter_id,
      });
      return { message: 'Cập nhật tủ sách thành công', libraryId: existing.id };
    }

    const newEntry = await libraryRepository.create({
      user_id: userId,
      story_id,
      status: status || 'reading',
      last_read_chapter_id,
    });

    return newEntry;
  }

  async removeFromLibrary(userId, storyId) {
    const deleted = await libraryRepository.delete(userId, storyId);
    if (!deleted) {
      throw new Error('Truyện không tồn tại trong tủ sách');
    }
    return { message: 'Xóa khỏi tủ sách thành công' };
  }
}

module.exports = new LibraryService();