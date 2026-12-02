'use strict';
const { Op } = require('sequelize');
const { Comment, Rating, Report, Book, Chapter, User, UserViolation, RefreshToken, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { parsePagination, likeEscape } = require('../../utils/pagination');
const audit = require('../../services/audit.service');
const notif = require('../../services/notification.service');
const social = require('../social/social.service');
const chapters = require('../chapters/chapters.service');

const userInc = { model: User, as: 'user', attributes: ['id', 'email', 'display_name', 'status'] };

async function listComments(query) {
  const p = parsePagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.book_id) where.book_id = query.book_id;
  if (query.user_id) where.user_id = query.user_id;
  if (query.q) where.content = { [Op.like]: `%${likeEscape(query.q)}%` };
  return { ...(await Comment.findAndCountAll({ where, include: [userInc], order: [['id', 'DESC']], limit: p.limit, offset: p.offset })), ...p };
}
async function setCommentStatus(id, status, ctx) {
  const c = await Comment.findByPk(id);
  if (!c) throw ApiError.notFound();
  const before = c.status;
  await c.update({ status });
  await audit.log(ctx, `comment.${status}`, 'comment', id, { status: before }, { status });
  return c;
}
async function deleteComment(id, ctx) {
  const c = await Comment.findByPk(id);
  if (!c) throw ApiError.notFound();
  await c.destroy();
  await audit.log(ctx, 'comment.delete', 'comment', id, { content: c.content.slice(0, 200), user_id: c.user_id }, null);
}
async function listRatings(query) {
  const p = parsePagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.book_id) where.book_id = query.book_id;
  return { ...(await Rating.findAndCountAll({ where, include: [userInc], order: [['id', 'DESC']], limit: p.limit, offset: p.offset })), ...p };
}
async function setRatingStatus(id, status, ctx) {
  const r = await Rating.findByPk(id);
  if (!r) throw ApiError.notFound();
  await sequelize.transaction(async t => { await r.update({ status }, { transaction: t }); await social.recomputeRating(r.book_id, t); });
  await audit.log(ctx, `rating.${status}`, 'rating', id, null, { status });
  return r;
}

// ---------- reports ----------
async function listReports(query) {
  const p = parsePagination(query);
  const where = {};
  for (const k of ['status', 'target_type', 'reason']) if (query[k]) where[k] = query[k];
  return {
    ...(await Report.findAndCountAll({
      where, include: [{ model: User, as: 'reporter', attributes: ['id', 'display_name', 'email'] }, { model: User, as: 'handler', attributes: ['id', 'display_name'] }],
      order: [['status', 'ASC'], ['id', 'DESC']], limit: p.limit, offset: p.offset
    })), ...p
  };
}
const TARGETS = { book: Book, chapter: Chapter, comment: Comment, user: User, copyright: Book };
async function reportDetail(id) {
  const r = await Report.findByPk(id, { include: [{ model: User, as: 'reporter', attributes: ['id', 'display_name', 'email'] }] });
  if (!r) throw ApiError.notFound();
  const target = await TARGETS[r.target_type].findByPk(r.target_id, { paranoid: false, attributes: { exclude: ['password_hash', 'token_version', 'admin_note', 'google_id'] } });
  const sameTarget = await Report.count({ where: { target_type: r.target_type, target_id: r.target_id } });
  return { report: r, target, total_reports_on_target: sameTarget };
}
async function targetOwner(report) {
  if (report.target_type === 'user') return report.target_id;
  if (report.target_type === 'comment') return (await Comment.findByPk(report.target_id, { paranoid: false }))?.user_id || null;
  return null;
}
/** action: none | hide_comment | hide_chapter | hide_book | warn_user | mute_user | lock_user */
async function handleReport(id, { status, resolution, action = 'none', until }, ctx) {
  const rep = await Report.findByPk(id);
  if (!rep) throw ApiError.notFound();
  if (['resolved', 'rejected'].includes(rep.status)) throw ApiError.conflict('Báo cáo đã được xử lý', 'ALREADY_HANDLED');
  await sequelize.transaction(async t => {
    if (action === 'hide_comment') { if (rep.target_type !== 'comment') throw ApiError.badRequest('Hành động không phù hợp'); await Comment.update({ status: 'hidden' }, { where: { id: rep.target_id }, transaction: t }); }
    if (action === 'hide_chapter') { if (rep.target_type !== 'chapter') throw ApiError.badRequest('Hành động không phù hợp'); await Chapter.update({ status: 'hidden' }, { where: { id: rep.target_id }, transaction: t }); const c = await Chapter.findByPk(rep.target_id, { transaction: t }); if (c) await chapters.recomputeBook(c.book_id, t); }
    if (action === 'hide_book') { if (!['book', 'copyright'].includes(rep.target_type)) throw ApiError.badRequest('Hành động không phù hợp'); await Book.update({ is_hidden: true }, { where: { id: rep.target_id }, transaction: t }); }
    if (['warn_user', 'mute_user', 'lock_user'].includes(action)) {
      const uid = await targetOwner(rep);
      if (!uid) throw ApiError.badRequest('Báo cáo này không gắn với người dùng cụ thể');
      const type = { warn_user: 'warning', mute_user: 'mute', lock_user: 'lock' }[action];
      await UserViolation.create({ user_id: uid, type, reason: resolution || rep.reason, report_id: rep.id, expires_at: until || null, created_by: ctx.actorId }, { transaction: t });
      if (type === 'lock') {
        await User.update({ status: 'locked', locked_reason: resolution || rep.reason, locked_until: until || null }, { where: { id: uid }, transaction: t });
        await User.increment({ token_version: 1 }, { where: { id: uid }, transaction: t });
        await RefreshToken.update({ revoked_at: new Date() }, { where: { user_id: uid, revoked_at: null }, transaction: t });
      }
      await notif.notify(uid, { type: 'system', title: type === 'warning' ? 'Bạn nhận được cảnh báo vi phạm' : type === 'mute' ? 'Bạn bị hạn chế bình luận' : 'Tài khoản của bạn bị khóa', body: resolution || rep.reason }, { transaction: t });
    }
    await rep.update({ status, resolution: resolution || null, handled_by: ctx.actorId, handled_at: new Date() }, { transaction: t });
    if (rep.target_type === 'chapter' && ['resolved', 'rejected'].includes(status)) {
      const open = await Report.count({ where: { target_type: 'chapter', target_id: rep.target_id, status: { [Op.in]: ['open', 'reviewing'] }, id: { [Op.ne]: rep.id } }, transaction: t });
      if (!open) await Chapter.update({ is_reported: false }, { where: { id: rep.target_id }, transaction: t });
    }
    if (['resolved', 'rejected'].includes(status)) await notif.notify(rep.reporter_id, { type: 'system', title: 'Báo cáo của bạn đã được xử lý', body: resolution || undefined }, { transaction: t });
  });
  await audit.log(ctx, 'report.handle', 'report', id, null, { status, action });
  return Report.findByPk(id);
}
async function addViolation(userId, { type, reason, until }, ctx) {
  const u = await User.findByPk(userId);
  if (!u) throw ApiError.notFound();
  const v = await UserViolation.create({ user_id: userId, type, reason, expires_at: until || null, created_by: ctx.actorId });
  await notif.notify(userId, { type: 'system', title: 'Bạn nhận được cảnh báo từ quản trị', body: reason });
  await audit.log(ctx, 'user.violation', 'user', userId, null, { type, reason });
  return v;
}
module.exports = { listComments, setCommentStatus, deleteComment, listRatings, setRatingStatus, listReports, reportDetail, handleReport, addViolation };
