const { User } = require('../models');
const { Op } = require('sequelize');

class UserRepository {
  async create(data) {
    return await User.create(data);
  }

  async findById(id) {
    return await User.findByPk(id);
  }

  async findByEmail(email) {
    return await User.findOne({ where: { email } });
  }

  async findByUsername(username) {
    return await User.findOne({ where: { username } });
  }

  async update(id, updateData) {
    const user = await User.findByPk(id);
    if (!user) return null;
    return await user.update(updateData);
  }

  async updateCoinBalance(id, amount, transaction = null) {
    const user = await User.findByPk(id, { transaction });
    if (!user) return null;
    return await user.increment('coinBalance', { by: amount, transaction });
  }

  async delete(id) {
    return await User.destroy({ where: { id } });
  }

  async findAllForAdmin({ page = 1, limit = 10, search, role, status }) {
    const offset = (page - 1) * limit;
    const where = {};

    if (search) {
      where[Op.or] = [
        { username: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (role) where.role = role;
    if (status) where.status = status;

    const { count, rows } = await User.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['password'] },
    });

    return { totalItems: count, users: rows, totalPages: Math.ceil(count / limit), currentPage: page };
  }

  async countTotalUsers() {
    return await User.count();
  }

  async countByRole(role) {
    return await User.count({ where: { role } });
  }

  async countByStatus(status) {
    return await User.count({ where: { status } });
  }
}

module.exports = new UserRepository();