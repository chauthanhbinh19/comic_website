const { bannerRepository } = require('../repositories');

class BannerService {
  async getBanners() {
    return await bannerRepository.getActiveBanners();
  }

  async createBanner(data) {
    return await bannerRepository.create(data);
  }

  async updateBanner(id, data) {
    return await bannerRepository.update(id, data);
  }

  async removeBanner(id) {
    return await bannerRepository.delete(id);
  }
}

module.exports = new BannerService();