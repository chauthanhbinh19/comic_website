const { notificationService } = require('../services');

class NotificationController {
  async getNotifications(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10 } = req.query;
      const result = await notificationService.getNotifications(userId, page, limit);
      return res.status(200).json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  async markRead(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      await notificationService.readNotification(id, userId);
      return res.status(200).json({ success: true, message: 'Đã đánh dấu đã đọc' });
    } catch (error) { next(error); }
  }

  async markAllRead(req, res, next) {
    try {
      const userId = req.user.id;
      await notificationService.readAllNotifications(userId);
      return res.status(200).json({ success: true, message: 'Đã đọc tất cả thông báo' });
    } catch (error) { next(error); }
  }
}

module.exports = new NotificationController();