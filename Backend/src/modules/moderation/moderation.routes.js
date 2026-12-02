'use strict';
const router = require('express').Router();
const svc = require('./moderation.service');
const { validate, idParam } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { ok, paged, noContent, created } = require('../../utils/response');
const pg = { page: { type: 'integer' }, limit: { type: 'integer' } };
const wrap = (res, o) => paged(res, o, o.page, o.limit);

router.get('/comments', requirePermission('moderation.view'), validate({ query: { status: { type: 'enum', values: ['visible', 'pending', 'hidden', 'deleted'] }, book_id: { type: 'integer' }, user_id: { type: 'integer' }, q: { type: 'string', maxLength: 100 }, ...pg } }),
  async (req, res) => wrap(res, await svc.listComments(req.valid.query)));
router.patch('/comments/:id', requirePermission('moderation.handle'), validate({ params: idParam, body: { status: { type: 'enum', values: ['visible', 'pending', 'hidden'], required: true } } }),
  async (req, res) => ok(res, await svc.setCommentStatus(req.valid.params.id, req.valid.body.status, req.ctx)));
router.delete('/comments/:id', requirePermission('moderation.handle'), validate({ params: idParam }), async (req, res) => { await svc.deleteComment(req.valid.params.id, req.ctx); noContent(res); });
router.get('/ratings', requirePermission('moderation.view'), validate({ query: { status: { type: 'enum', values: ['visible', 'pending', 'hidden'] }, book_id: { type: 'integer' }, ...pg } }), async (req, res) => wrap(res, await svc.listRatings(req.valid.query)));
router.patch('/ratings/:id', requirePermission('moderation.handle'), validate({ params: idParam, body: { status: { type: 'enum', values: ['visible', 'pending', 'hidden'], required: true } } }),
  async (req, res) => ok(res, await svc.setRatingStatus(req.valid.params.id, req.valid.body.status, req.ctx)));
router.get('/reports', requirePermission('moderation.view'), validate({ query: { status: { type: 'enum', values: ['open', 'reviewing', 'resolved', 'rejected'] }, target_type: { type: 'enum', values: ['book', 'chapter', 'comment', 'user', 'copyright'] }, reason: { type: 'string', maxLength: 64 }, ...pg } }),
  async (req, res) => wrap(res, await svc.listReports(req.valid.query)));
router.get('/reports/:id', requirePermission('moderation.view'), validate({ params: idParam }), async (req, res) => ok(res, await svc.reportDetail(req.valid.params.id)));
router.post('/reports/:id/handle', requirePermission('moderation.handle'), validate({
  params: idParam, body: {
    status: { type: 'enum', values: ['reviewing', 'resolved', 'rejected'], required: true }, resolution: { type: 'string', maxLength: 2000 },
    action: { type: 'enum', values: ['none', 'hide_comment', 'hide_chapter', 'hide_book', 'warn_user', 'mute_user', 'lock_user'] }, until: { type: 'date' }
  }
}), async (req, res) => ok(res, await svc.handleReport(req.valid.params.id, req.valid.body, req.ctx)));
router.post('/users/:id/violations', requirePermission('moderation.handle'), validate({ params: idParam, body: { type: { type: 'enum', values: ['warning', 'mute'], required: true }, reason: { type: 'string', required: true, maxLength: 255 }, until: { type: 'date' } } }),
  async (req, res) => created(res, await svc.addViolation(req.valid.params.id, req.valid.body, req.ctx)));
module.exports = router;
