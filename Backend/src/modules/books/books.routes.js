'use strict';
const router = require('express').Router();
const c = require('./books.controller');
const s = require('./books.schema');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { imageUploader, fileInfo } = require('../../middlewares/upload');
const { ok } = require('../../utils/response');
const ApiError = require('../../utils/ApiError');

router.get('/', requirePermission('book.view'), validate(s.list), c.list);
router.get('/:id', requirePermission('book.view'), validate(s.id), c.get);
router.post('/', requirePermission('book.create'), validate(s.create), c.create);
router.patch('/:id', requirePermission('book.update'), validate(s.update, { partial: true }), c.update);
router.delete('/:id', requirePermission('book.delete'), validate(s.id), c.remove);
router.post('/:id/restore', requirePermission('book.delete'), validate(s.id), c.restore);
router.post('/:id/publish', requirePermission('book.publish'), validate(s.id), c.publish);
router.post('/:id/unpublish', requirePermission('book.publish'), validate(s.id), c.unpublish);
router.post('/:id/schedule', requirePermission('book.publish'), validate(s.schedule), c.schedule);
router.patch('/:id/flags', requirePermission('book.update'), validate(s.flags), c.flags);

// image upload for covers / banners (returns the URL; client then PATCHes the book)
const up = imageUploader('books', { maxFiles: 1 });
router.post('/uploads/image', requirePermission('book.create', 'book.update'), ...up.single('image'), (req, res) => {
  if (!req.file) throw ApiError.badRequest('Thiếu file ảnh');
  ok(res, fileInfo(req.file));
});
module.exports = router;
