'use strict';
const router = require('express').Router();
const c = require('./chapters.controller');
const s = require('./chapters.schema');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { imageUploader } = require('../../middlewares/upload');
const env = require('../../config/env');

const imgs = imageUploader('chapters', { maxFiles: env.upload.maxFiles });
// nested under books
router.get('/books/:bookId/chapters', requirePermission('chapter.view'), validate(s.list), c.list);
router.post('/books/:bookId/chapters', requirePermission('chapter.create'), validate(s.create), c.create);
router.post('/books/:bookId/chapters/bulk', requirePermission('chapter.create'), validate(s.bulk), c.bulk);
router.put('/books/:bookId/chapters/order', requirePermission('chapter.update'), validate(s.reorder), c.reorder);
// chapters
router.get('/chapters/reported', requirePermission('chapter.view', 'moderation.view'), validate(s.reported), c.reported);
router.get('/chapters/:id', requirePermission('chapter.view'), validate(s.id), c.get);
router.patch('/chapters/:id', requirePermission('chapter.update'), validate(s.update, { partial: true }), c.update);
router.delete('/chapters/:id', requirePermission('chapter.delete'), validate(s.id), c.remove);
router.post('/chapters/:id/restore', requirePermission('chapter.delete'), validate(s.id), c.restore);
router.get('/chapters/:id/preview', requirePermission('chapter.view'), validate(s.id), c.preview);
router.get('/chapters/:id/check', requirePermission('chapter.view'), validate(s.id), c.check);
router.post('/chapters/:id/publish', requirePermission('chapter.publish'), validate(s.id), c.publish);
router.post('/chapters/:id/unpublish', requirePermission('chapter.publish'), validate(s.id), c.unpublish);
router.post('/chapters/:id/schedule', requirePermission('chapter.publish'), validate(s.schedule), c.schedule);
router.post('/chapters/:id/lock', requirePermission('chapter.publish', 'moderation.handle'), validate(s.lock), c.lock);
// images (multipart field: images)
router.post('/chapters/:id/images', requirePermission('chapter.update'), validate(s.id), ...imgs.array('images'), c.addImages);
router.put('/chapters/:id/images/order', requirePermission('chapter.update'), validate(s.imgReorder), c.reorderImages);
router.delete('/chapters/:id/images/:imageId', requirePermission('chapter.update'), validate(s.imgDelete), c.removeImage);
// versions
router.get('/chapters/:id/versions', requirePermission('chapter.view'), validate(s.id), c.versions);
router.get('/chapters/:id/versions/:version', requirePermission('chapter.view'), validate(s.version), c.version);
router.post('/chapters/:id/versions/:version/restore', requirePermission('chapter.update'), validate(s.version), c.restoreVersion);
module.exports = router;
