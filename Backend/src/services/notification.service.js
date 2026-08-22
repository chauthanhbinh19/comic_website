const { notificationRepository } = require('../repositories');

class NotificationService {
  async getNotifications(userId, page, limit) {
    return await notificationRepository.getByUser(userId, page, limit);
  }

  async readNotification(id, userId) {
    return await notificationRepository.markAsRead(id, userId);
  }

  async readAllNotifications(userId) {
    return await notificationRepository.markAllAsRead(userId);
  }
}

module.exports = new NotificationService();