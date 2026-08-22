const { Report, User } = require('../models');

class ReportRepository {
  async create(data) {
    return await Report.create(data);
  }

  async findAll(status, page = 1, limit = 10) {
    const where = status ? { status } : {};
    const offset = (page - 1) * limit;
    return await Report.findAndCountAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'email'] }],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });
  }

  async updateStatus(id, status) {
    return await Report.update({ status }, { where: { id } });
  }
}

module.exports = new ReportRepository();