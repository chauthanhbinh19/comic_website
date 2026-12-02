'use strict';
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const { cloudinary, configured } = require('../config/cloudinary');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

function imageUploader(folder, { maxFiles = 1 } = {}) {
  const storage = new CloudinaryStorage({
    cloudinary,
    params: async () => ({ folder: `${env.cloudinary.folder}/${folder}`, resource_type: 'image' }),
  });
  const m = multer({
    storage,
    limits: { fileSize: env.upload.maxImageMb * 1024 * 1024, files: maxFiles },
    fileFilter: (req, file, cb) => (ALLOWED.has(file.mimetype) ? cb(null, true) : cb(ApiError.badRequest('Chỉ chấp nhận ảnh JPEG/PNG/WebP/GIF/AVIF', undefined, 'INVALID_FILE_TYPE'))),
  });
  const guard = (req, res, next) => { if (!configured) throw ApiError.unavailable('Chưa cấu hình Cloudinary', 'UPLOAD_NOT_CONFIGURED'); next(); };
  return {
    single: field => [guard, m.single(field)],
    array: field => [guard, m.array(field, maxFiles)],
  };
}

const deleteImage = async publicId => { if (configured && publicId) await cloudinary.uploader.destroy(publicId).catch(() => {}); };
// multer-storage-cloudinary: file.path = secure url, file.filename = public_id
const fileInfo = f => ({ url: f.path, public_id: f.filename, size: f.size, width: f.width, height: f.height });

module.exports = { imageUploader, deleteImage, fileInfo };
