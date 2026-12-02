'use strict';
const svc = require('./users.service');
const { ok, paged, noContent } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');
const { fileInfo } = require('../../middlewares/upload');
const ApiError = require('../../utils/ApiError');

// reader self-service
// permissions let the admin UI show only the menus the staff member may use
exports.me = async (req, res) => ok(res, { ...(await svc.me(req.user)).toJSON(), permissions: [...req.auth.permissions] });
exports.update = async (req, res) => ok(res, await svc.updateProfile(req.user, req.valid.body));
exports.avatar = async (req, res) => { if (!req.file) throw ApiError.badRequest('Thiếu file ảnh'); ok(res, await svc.setAvatar(req.user, fileInfo(req.file))); };
exports.remove = async (req, res) => { await svc.deleteAccount(req.user, req.valid.body.password, req.ctx); noContent(res); };
exports.export = async (req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="my-data.json"');
  ok(res, await svc.exportData(req.user));
};

// admin
exports.adminList = async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.adminList(p, req.valid.query), p.page, p.limit); };
exports.adminDetail = async (req, res) => ok(res, await svc.adminDetail(req.valid.params.id));
exports.adminUpdate = async (req, res) => ok(res, await svc.adminUpdate(req.valid.params.id, req.valid.body, req.ctx));
exports.setStatus = async (req, res) => ok(res, await svc.setStatus(req.valid.params.id, req.valid.body, req.ctx));
exports.adminDelete = async (req, res) => { await svc.adminDelete(req.valid.params.id, req.ctx); noContent(res); };
exports.adminRestore = async (req, res) => ok(res, await svc.adminRestore(req.valid.params.id, req.ctx));
exports.forceLogout = async (req, res) => { await svc.forceLogout(req.valid.params.id, req.ctx); noContent(res); };
exports.addNote = async (req, res) => { await svc.addNote(req.valid.params.id, req.valid.body.note, req.ctx); noContent(res); };
exports.getNote = async (req, res) => ok(res, await svc.getNote(req.valid.params.id));
exports.tab = async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.adminTab(req.valid.params.id, req.valid.params.tab, p), p.page, p.limit); };
