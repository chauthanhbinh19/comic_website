const { CoinPackage } = require('../models');

class CoinPackageRepository {
  async findAll() {
    return await CoinPackage.findAll();
  }

  async findById(id) {
    return await CoinPackage.findByPk(id);
  }
}

module.exports = new CoinPackageRepository();