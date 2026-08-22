const { Notification } = require('../models');

class NotificationRepository {
  async getByUser(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    return await Notification.findAndCountAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });
  }

  async create(data) {
    return await Notification.create(data);
  }

  async markAsRead(id, userId) {
    return await Notification.update({ isRead: true }, { where: { id, userId } });
  }

  async markAllAsRead(userId) {
    return await Notification.update({ isRead: true }, { where: { userId } });
  }
}

module.exports = new NotificationRepository();