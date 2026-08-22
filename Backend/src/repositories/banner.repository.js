const { Banner } = require('../models');

class BannerRepository {
  async getActiveBanners() {
    return await Banner.findAll({
      where: { isActive: true },
      order: [['order', 'ASC'], ['createdAt', 'DESC']],
    });
  }

  async create(data) {
    return await Banner.create(data);
  }

  async update(id, data) {
    return await Banner.update(data, { where: { id } });
  }

  async delete(id) {
    return await Banner.destroy({ where: { id } });
  }
}

module.exports = new BannerRepository();