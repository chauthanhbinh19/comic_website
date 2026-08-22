const { UserSubscription } = require('../models');

class UserSubscriptionRepository {
  async create(data, transaction = null) {
    return await UserSubscription.create(data, { transaction });
  }
}

module.exports = new UserSubscriptionRepository();