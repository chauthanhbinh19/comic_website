const { reportService } = require('../services');

class ReportController {
  async createReport(req, res, next) {
    try {
      const userId = req.user.id;
      const report = await reportService.sendReport(userId, req.body);
      return res.status(201).json({ success: true, data: report });
    } catch (error) { next(error); }
  }

  async getReports(req, res, next) {
    try {
      const { status, page = 1, limit = 10 } = req.query;
      const reports = await reportService.getAllReports(status, page, limit);
      return res.status(200).json({ success: true, data: reports });
    } catch (error) { next(error); }
  }

  async handleReport(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      await reportService.updateReportStatus(id, status);
      return res.status(200).json({ success: true, message: 'Cập nhật trạng thái báo cáo thành công' });
    } catch (error) { next(error); }
  }
}

module.exports = new ReportController();