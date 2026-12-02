'use strict';
const svc = require('./rbac.service');
const usersSvc = require('../users/users.service');
const { ok, created, noContent, paged } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');

exports.permissions = async (req, res) => ok(res, await svc.listPermissions());
exports.roles = async (req, res) => ok(res, await svc.listRoles(req.query));
exports.role = async (req, res) => ok(res, await svc.getRole(req.valid.params.id));
exports.createRole = async (req, res) => created(res, await svc.createRole(req.valid.body, req.ctx));
exports.updateRole = async (req, res) => ok(res, await svc.updateRole(req.valid.params.id, req.valid.body, req.ctx));
exports.deleteRole = async (req, res) => { await svc.deleteRole(req.valid.params.id, req.ctx); noContent(res); };
exports.staffList = async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await usersSvc.adminList(p, req.valid.query, { scope: 'admin' }), p.page, p.limit); };
exports.staffCreate = async (req, res) => created(res, await svc.createStaff(req.valid.body, req.ctx));
exports.staffRole = async (req, res) => ok(res, await svc.changeStaffRole(req.valid.params.id, req.valid.body.role_id, req.ctx));
