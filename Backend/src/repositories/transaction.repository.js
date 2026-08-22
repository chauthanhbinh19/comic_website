const { Transaction, VipPackage, CoinPackage } = require('../models');

class TransactionRepository {
  async create(data, transaction = null) {
    return await Transaction.create(data, { transaction });
  }

  async findByCode(transactionCode) {
    return await Transaction.findOne({ where: { transactionCode } });
  }

  async updateStatus(id, status, transaction = null) {
    const tx = await Transaction.findByPk(id);
    if (!tx) return null;
    return await tx.update({ status }, { transaction });
  }

  async getUserHistory(userId) {
    return await Transaction.findAll({
      where: { userId },
      include: [VipPackage, CoinPackage],
      order: [['createdAt', 'DESC']],
    });
  }

  async findAllForAdmin({ page = 1, limit = 20, status, type } = {}) {
    const where = {};
    if (status) where.status = status;
    if (type) where.type = type;
    const result = await Transaction.findAndCountAll({
      where,
      include: [VipPackage, CoinPackage],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
      order: [['createdAt', 'DESC']],
    });
    return { totalItems: result.count, transactions: result.rows, totalPages: Math.ceil(result.count / limit), currentPage: Number(page) };
  }
}

module.exports = new TransactionRepository();