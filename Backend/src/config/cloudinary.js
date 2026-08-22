const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Storage cho ảnh đại diện & bìa truyện
const imageStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'story_app/images',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  },
});

// Storage cho ảnh các trang truyện (Manga/Comic)
const chapterPagesStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'story_app/chapters',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  },
});

const uploadImage = multer({ storage: imageStorage });
const uploadChapterPages = multer({ storage: chapterPagesStorage });

module.exports = {
  cloudinary,
  uploadImage,
  uploadChapterPages,
};