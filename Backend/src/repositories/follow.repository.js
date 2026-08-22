const { Follow } = require('../models');

class FollowRepository {
  async findOne(userId, targetId, targetType) {
    return await Follow.findOne({ where: { userId, targetId, targetType } });
  }

  async create(userId, targetId, targetType) {
    return await Follow.create({ userId, targetId, targetType });
  }

  async delete(userId, targetId, targetType) {
    return await Follow.destroy({ where: { userId, targetId, targetType } });
  }

  async getUserFollows(userId, targetType) {
    const where = { userId };
    if (targetType) where.targetType = targetType;
    return await Follow.findAll({ where, order: [['createdAt', 'DESC']] });
  }
}

module.exports = new FollowRepository();