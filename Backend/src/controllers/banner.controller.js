const { bannerService } = require('../services');

class BannerController {
  async getBanners(req, res, next) {
    try {
      const banners = await bannerService.getBanners();
      return res.status(200).json({ success: true, data: banners });
    } catch (error) { next(error); }
  }

  async createBanner(req, res, next) {
    try {
      const banner = await bannerService.createBanner(req.body);
      return res.status(201).json({ success: true, data: banner });
    } catch (error) { next(error); }
  }

  async updateBanner(req, res, next) {
    try {
      const { id } = req.params;
      await bannerService.updateBanner(id, req.body);
      return res.status(200).json({ success: true, message: 'Cập nhật banner thành công' });
    } catch (error) { next(error); }
  }

  async deleteBanner(req, res, next) {
    try {
      const { id } = req.params;
      await bannerService.removeBanner(id);
      return res.status(200).json({ success: true, message: 'Xóa banner thành công' });
    } catch (error) { next(error); }
  }
}

module.exports = new BannerController();