'use strict';
const svc = require('./books.service');
const { ok, created, paged, noContent } = require('../../utils/response');

exports.list = async (req, res) => { const out = await svc.list(req.valid.query); paged(res, out, out.page, out.limit); };
exports.get = async (req, res) => ok(res, await svc.get(req.valid.params.id));
exports.create = async (req, res) => created(res, await svc.create(req.valid.body, req.ctx));
exports.update = async (req, res) => ok(res, await svc.update(req.valid.params.id, req.valid.body, req.ctx));
exports.remove = async (req, res) => { await svc.remove(req.valid.params.id, req.ctx); noContent(res); };
exports.restore = async (req, res) => ok(res, await svc.restore(req.valid.params.id, req.ctx));
exports.publish = async (req, res) => ok(res, await svc.setPublish(req.valid.params.id, 'publish', req.ctx));
exports.unpublish = async (req, res) => ok(res, await svc.setPublish(req.valid.params.id, 'unpublish', req.ctx));
exports.schedule = async (req, res) => ok(res, await svc.setPublish(req.valid.params.id, 'schedule', req.ctx, req.valid.body.publish_at));
exports.flags = async (req, res) => ok(res, await svc.setFlags(req.valid.params.id, req.valid.body, req.ctx));
