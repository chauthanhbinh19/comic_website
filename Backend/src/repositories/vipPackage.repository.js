const { VipPackage } = require('../models');

class VipPackageRepository {
  async findAllActive() {
    return await VipPackage.findAll({ where: { isActive: true } });
  }

  async findById(id) {
    return await VipPackage.findByPk(id);
  }
}

module.exports = new VipPackageRepository();