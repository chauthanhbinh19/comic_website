'use strict';
// Generic admin CRUD built on top of Sequelize models: list/get/create/update/delete/restore + audit log.
const { Op } = require('sequelize');
const express = require('express');
const ApiError = require('./ApiError');
const { ok, created, paged, noContent } = require('./response');
const { parsePagination, parseSort, likeEscape } = require('./pagination');
const { validate, idParam } = require('./validator');
const { requirePermission } = require('../middlewares/auth');
const audit = require('../services/audit.service');
const { uniqueSlug } = require('./slug');

function crudService(Model, { entity, searchFields = ['name'], filterFields = [], sortFields = ['id', 'created_at'], slugFrom, include, beforeSave, afterSave, beforeDelete, defaultSort = [['id', 'DESC']] }) {
  const paranoid = Boolean(Model.options.paranoid);
  return {
    async list(query) {
      const p = parsePagination(query);
      const where = {};
      if (query.q) { const l = `%${likeEscape(query.q)}%`; where[Op.or] = searchFields.map(f => ({ [f]: { [Op.like]: l } })); }
      for (const f of filterFields) if (query[f] !== undefined) where[f] = query[f];
      const res = await Model.findAndCountAll({ where, include, paranoid: !(paranoid && query.deleted), limit: p.limit, offset: p.offset, order: parseSort(query.sort, sortFields, defaultSort), distinct: true });
      if (paranoid && query.deleted) res.rows = res.rows.filter(r => r.deleted_at);
      return { ...res, ...p };
    },
    async get(id) {
      const row = await Model.findByPk(id, { include, paranoid: false });
      if (!row) throw ApiError.notFound();
      return row;
    },
    async create(data, ctx) {
      const payload = { ...data };
      if (slugFrom && !payload.slug) payload.slug = await uniqueSlug(Model, payload[slugFrom]);
      if (beforeSave) await beforeSave(payload, null, ctx);
      const row = await Model.create(payload);
      if (afterSave) await afterSave(row, payload, ctx);
      await audit.log(ctx, `${entity}.create`, entity, row.id, null, payload);
      return this.get(row.id);
    },
    async update(id, data, ctx) {
      const row = await Model.findByPk(id);
      if (!row) throw ApiError.notFound();
      const before = row.toJSON();
      const payload = { ...data };
      if (payload.slug) payload.slug = await uniqueSlug(Model, payload.slug, { excludeId: id });
      if (beforeSave) await beforeSave(payload, row, ctx);
      await row.update(payload);
      if (afterSave) await afterSave(row, payload, ctx);
      await audit.log(ctx, `${entity}.update`, entity, id, before, payload);
      return this.get(id);
    },
    async remove(id, ctx) {
      const row = await Model.findByPk(id);
      if (!row) throw ApiError.notFound();
      if (beforeDelete) await beforeDelete(row, ctx);
      await row.destroy();
      await audit.log(ctx, `${entity}.delete`, entity, id, row, null);
    },
    async restore(id, ctx) {
      if (!paranoid) throw ApiError.badRequest('Tài nguyên này không hỗ trợ khôi phục');
      const row = await Model.findByPk(id, { paranoid: false });
      if (!row || !row.deleted_at) throw ApiError.notFound('Không có bản ghi đã xóa');
      await row.restore();
      await audit.log(ctx, `${entity}.restore`, entity, id, null, null);
      return this.get(id);
    },
  };
}

// Build an express Router with validation + permission checks.
// perm: 'author' -> author.view/create/update/delete, or an explicit map { view, create, update, delete }
const permMap = perm => (typeof perm === 'string' ? { view: `${perm}.view`, create: `${perm}.create`, update: `${perm}.update`, delete: `${perm}.delete` } : perm);
// helper for modules that only define <module>.view and <module>.manage
const managed = (mod, manage = `${mod}.manage`) => ({ view: `${mod}.view`, create: manage, update: manage, delete: manage });

function crudRouter(svc, { perm, createSchema, updateSchema, listQuery = {}, restore = true }) {
  const P = permMap(perm);
  const r = express.Router();
  const q = { q: { type: 'string', maxLength: 100 }, page: { type: 'integer' }, limit: { type: 'integer' }, sort: { type: 'string', maxLength: 100 }, deleted: { type: 'boolean' }, ...listQuery };
  r.get('/', requirePermission(P.view), validate({ query: q }), async (req, res) => { const out = await svc.list(req.valid.query); paged(res, out, out.page, out.limit); });
  r.get('/:id', requirePermission(P.view), validate({ params: idParam }), async (req, res) => ok(res, await svc.get(req.valid.params.id)));
  r.post('/', requirePermission(P.create), validate({ body: createSchema }), async (req, res) => created(res, await svc.create(req.valid.body, req.ctx)));
  r.patch('/:id', requirePermission(P.update), validate({ params: idParam, body: updateSchema || createSchema }, { partial: true }), async (req, res) => ok(res, await svc.update(req.valid.params.id, req.valid.body, req.ctx)));
  r.delete('/:id', requirePermission(P.delete), validate({ params: idParam }), async (req, res) => { await svc.remove(req.valid.params.id, req.ctx); noContent(res); });
  if (restore) r.post('/:id/restore', requirePermission(P.delete), validate({ params: idParam }), async (req, res) => ok(res, await svc.restore(req.valid.params.id, req.ctx)));
  return r;
}
module.exports = { crudService, crudRouter, managed };
