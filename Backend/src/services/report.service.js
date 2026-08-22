const { reportRepository } = require('../repositories');

class ReportService {
  async sendReport(userId, data) {
    return await reportRepository.create({ ...data, userId });
  }

  async getAllReports(status, page, limit) {
    return await reportRepository.findAll(status, page, limit);
  }

  async updateReportStatus(id, status) {
    return await reportRepository.updateStatus(id, status);
  }
}

module.exports = new ReportService();