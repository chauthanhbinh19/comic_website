const express = require('express');
const router = express.Router();
const { uploadImage, uploadChapterPages } = require('../config/cloudinary');
const { authenticate, authorizeAdmin } = require('../middlewares/auth.middleware');

// Upload 1 ảnh (Bìa truyện, Avatar)
router.post('/single', authenticate, uploadImage.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Vui lòng chọn file ảnh!' });
  }
  res.status(200).json({
    success: true,
    message: 'Upload ảnh thành công!',
    url: req.file.path,
  });
});

// Upload nhiều ảnh cùng lúc (Các trang ảnh của Chapter)
router.post('/chapter-pages', authenticate, authorizeAdmin, uploadChapterPages.array('files', 100), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'Vui lòng chọn ít nhất 1 file ảnh!' });
  }
  const imageUrls = req.files.map((file) => file.path);
  res.status(200).json({
    success: true,
    message: 'Upload danh sách trang ảnh thành công!',
    urls: imageUrls,
  });
});

module.exports = router;