const express = require('express');
const router = express.Router();
const { bannerController } = require('../controllers');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Public
router.get('/', bannerController.getBanners);

// Admin Management
router.post('/', bannerController.createBanner);
router.put('/:id', bannerController.updateBanner);
router.delete('/:id', bannerController.deleteBanner);

module.exports = router;