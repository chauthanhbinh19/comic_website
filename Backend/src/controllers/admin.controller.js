const { adminService } = require('../services');

class AdminController {
  async getStats(req, res, next) {
    try {
      const stats = await adminService.getDashboardStats();
      res.status(200).json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  }

  async getUsers(req, res, next) {
    try {
      const result = await adminService.getUsers(req.query);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async updateUserStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, role } = req.body;
      const updatedUser = await adminService.updateUser(id, { status, role });
      res.status(200).json({ success: true, message: 'Cập nhật user thành công!', data: updatedUser });
    } catch (error) {
      next(error);
    }
  }

  async getRevenueChart(req, res, next) {
    try {
      const { type } = req.query; // 'daily' hoặc 'monthly'
      const data = await adminService.getRevenueChartData(type);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getTopStories(req, res, next) {
    try {
      const stories = await adminService.getTopStories();
      res.status(200).json({ success: true, data: stories });
    } catch (error) {
      next(error);
    }
  }

  async getStories(req, res, next) {
    try { res.json({ success: true, data: await adminService.getStories(req.query) }); } catch (error) { next(error); }
  }

  async getComments(req, res, next) {
    try { res.json({ success: true, data: await adminService.getComments(req.query) }); } catch (error) { next(error); }
  }

  async deleteComment(req, res, next) {
    try { await adminService.deleteComment(req.params.id); res.json({ success: true, message: 'Đã xóa bình luận!' }); } catch (error) { next(error); }
  }

  async getTransactions(req, res, next) {
    try { res.json({ success: true, data: await adminService.getTransactions(req.query) }); } catch (error) { next(error); }
  }
}

module.exports = new AdminController();