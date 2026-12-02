'use strict';
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, Role, Wallet, WalletTransaction, UserMembership, MembershipPlan, ReadingHistory, LibraryItem, Rating, Comment, LoginAttempt,
  RefreshToken, PaymentTransaction, ChapterPurchase, Book, Chapter, UserViolation, SubscriptionHistory, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { likeEscape } = require('../../utils/pagination');
const authSvc = require('../auth/auth.service');
const audit = require('../../services/audit.service');
const { deleteImage } = require('../../middlewares/upload');

const PUBLIC_ATTRS = { exclude: ['password_hash', 'token_version', 'admin_note', 'google_id'] };

// ---------- self-service ----------
async function me(user) {
  const full = await User.findByPk(user.id, { attributes: PUBLIC_ATTRS, include: [{ model: Role, as: 'role', attributes: ['name', 'scope'] }] });
  return full;
}
async function updateProfile(user, data) {
  if (data.username && data.username !== user.username) {
    if (await User.count({ where: { username: data.username, id: { [Op.ne]: user.id } }, paranoid: false })) throw ApiError.conflict('Tên đăng nhập đã được sử dụng');
  }
  await user.update(data);
  return me(user);
}
async function setAvatar(user, file) {
  const old = user.avatar_public_id;
  await user.update({ avatar_url: file.url, avatar_public_id: file.public_id });
  await deleteImage(old);
  return me(user);
}
async function deleteAccount(user, password, ctx) {
  if (user.password_hash && !(await bcrypt.compare(password || '', user.password_hash))) throw ApiError.badRequest('Mật khẩu không đúng', undefined, 'WRONG_PASSWORD');
  await sequelize.transaction(async t => {
    // free unique identifiers so the email can be reused; soft delete keeps financial history intact
    await user.update({ email: `deleted+${user.id}.${Date.now()}@deleted.invalid`, username: null, google_id: null, phone: null, display_name: 'Người dùng đã xóa', avatar_url: null, status: 'banned' }, { transaction: t });
    await user.destroy({ transaction: t });
    await UserMembership.update({ status: 'cancelled', cancelled_at: new Date() }, { where: { user_id: user.id, status: 'active' }, transaction: t });
  });
  await authSvc.logoutAll(user.id);
  await audit.log({ ...ctx, actorId: user.id }, 'user.self_delete', 'user', user.id, null, null, { actorType: 'user' });
}
async function exportData(user) {
  const uid = user.id;
  const [profile, library, ratings, comments, history, purchases, payments, wallet, memberships] = await Promise.all([
    me(user),
    LibraryItem.findAll({ where: { user_id: uid } }),
    Rating.findAll({ where: { user_id: uid } }),
    Comment.findAll({ where: { user_id: uid }, attributes: ['id', 'book_id', 'chapter_id', 'content', 'created_at'] }),
    ReadingHistory.findAll({ where: { user_id: uid }, order: [['id', 'DESC']], limit: 5000 }),
    ChapterPurchase.findAll({ where: { user_id: uid } }),
    PaymentTransaction.findAll({ where: { user_id: uid }, attributes: { exclude: ['ip'] } }),
    WalletTransaction.findAll({ where: { user_id: uid }, order: [['id', 'DESC']], limit: 5000 }),
    UserMembership.findAll({ where: { user_id: uid } }),
  ]);
  return { exported_at: new Date(), profile, library, ratings, comments, reading_history: history, chapter_purchases: purchases, payments, wallet_ledger: wallet, memberships };
}

// ---------- admin ----------
function listWhere({ q, status, role_id, from, to, deleted }) {
  const where = {};
  if (q) { const l = `%${likeEscape(q)}%`; where[Op.or] = [{ email: { [Op.like]: l } }, { username: { [Op.like]: l } }, { display_name: { [Op.like]: l } }, { phone: { [Op.like]: l } }]; }
  if (status) where.status = status;
  if (role_id) where.role_id = role_id;
  if (from || to) where.created_at = { ...(from && { [Op.gte]: from }), ...(to && { [Op.lte]: to }) };
  if (deleted) where.deleted_at = { [Op.ne]: null };
  return where;
}
async function adminList({ page, limit, offset }, f, { scope = 'reader' } = {}) {
  return User.findAndCountAll({
    where: listWhere(f), paranoid: !f.deleted, attributes: PUBLIC_ATTRS, limit, offset, order: [['id', 'DESC']],
    include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'scope'], where: scope ? { scope } : undefined }],
  });
}
async function adminDetail(id) {
  const user = await User.findByPk(id, { paranoid: false, attributes: { exclude: ['password_hash', 'token_version', 'google_id'] }, include: [{ model: Role, as: 'role' }] });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');
  const [wallet, membership, sessions, stats] = await Promise.all([
    Wallet.findOne({ where: { user_id: id } }),
    UserMembership.findOne({ where: { user_id: id, status: 'active' }, include: [{ model: MembershipPlan, as: 'plan', paranoid: false }] }),
    RefreshToken.count({ where: { user_id: id, revoked_at: null, expires_at: { [Op.gt]: new Date() } } }),
    Promise.all([ReadingHistory.count({ where: { user_id: id } }), LibraryItem.count({ where: { user_id: id, is_favorite: true } }), Comment.count({ where: { user_id: id } }), Rating.count({ where: { user_id: id } })]),
  ]);
  return { user, wallet, membership, active_sessions: sessions, stats: { reads: stats[0], favorites: stats[1], comments: stats[2], ratings: stats[3] } };
}
async function adminUpdate(id, data, ctx) {
  const user = await User.findByPk(id);
  if (!user) throw ApiError.notFound();
  await assertCanManage(ctx, user);
  const before = user.toJSON();
  if (data.email && data.email !== user.email && (await User.count({ where: { email: data.email, id: { [Op.ne]: id } }, paranoid: false }))) throw ApiError.conflict('Email đã được sử dụng');
  if (data.email_verified === true) data.email_verified_at = new Date();
  delete data.email_verified;
  await user.update(data);
  await audit.log(ctx, 'user.update', 'user', id, before, data);
  return adminDetail(id);
}
// staff cannot touch accounts of equal/higher level
async function assertCanManage(ctx, target) {
  const actor = await User.findByPk(ctx.actorId, { include: [{ model: Role, as: 'role' }] });
  const role = await Role.findByPk(target.role_id);
  if (actor.id === target.id) throw ApiError.forbidden('Không thể tự thao tác lên chính mình', 'SELF_ACTION');
  if (role.level >= actor.role.level && actor.role.name !== 'super_admin') throw ApiError.forbidden('Không đủ cấp quyền với tài khoản này', 'INSUFFICIENT_LEVEL');
}
async function setStatus(id, { status, reason, until }, ctx) {
  const user = await User.findByPk(id);
  if (!user) throw ApiError.notFound();
  await assertCanManage(ctx, user);
  const before = user.status;
  await sequelize.transaction(async t => {
    await user.update({ status, locked_reason: status === 'active' ? null : reason || null, locked_until: status === 'locked' ? until || null : null }, { transaction: t });
    if (status === 'locked' || status === 'banned') {
      await User.increment({ token_version: 1 }, { where: { id }, transaction: t });
      await RefreshToken.update({ revoked_at: new Date() }, { where: { user_id: id, revoked_at: null }, transaction: t });
      await UserViolation.create({ user_id: id, type: status === 'banned' ? 'ban' : 'lock', reason: reason || 'Không nêu lý do', expires_at: until || null, created_by: ctx.actorId }, { transaction: t });
    }
  });
  await audit.log(ctx, `user.status.${status}`, 'user', id, { status: before }, { status, reason });
  return adminDetail(id);
}
async function adminDelete(id, ctx) {
  const user = await User.findByPk(id);
  if (!user) throw ApiError.notFound();
  await assertCanManage(ctx, user);
  await user.destroy();
  await authSvc.logoutAll(id);
  await audit.log(ctx, 'user.delete', 'user', id, { email: user.email }, null);
}
async function adminRestore(id, ctx) {
  const user = await User.findByPk(id, { paranoid: false });
  if (!user || !user.deleted_at) throw ApiError.notFound('Không có tài khoản đã xóa');
  await user.restore();
  await audit.log(ctx, 'user.restore', 'user', id, null, null);
  return adminDetail(id);
}
async function forceLogout(id, ctx) { await authSvc.logoutAll(id); await audit.log(ctx, 'user.force_logout', 'user', id, null, null); }
async function addNote(id, note, ctx) {
  const user = await User.findByPk(id);
  if (!user) throw ApiError.notFound();
  await user.update({ admin_note: note });
  await audit.log(ctx, 'user.note', 'user', id, null, null);
}
async function getNote(id) { const u = await User.findByPk(id, { attributes: ['id', 'admin_note'] }); if (!u) throw ApiError.notFound(); return u; }

// per-user activity tabs
const TABS = {
  reading: ({ id }, p) => ReadingHistory.findAndCountAll({ where: { user_id: id }, include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'slug'] }, { model: Chapter, as: 'chapter', attributes: ['id', 'number', 'title'] }], order: [['id', 'DESC']], ...p }),
  favorites: ({ id }, p) => LibraryItem.findAndCountAll({ where: { user_id: id, is_favorite: true }, include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'slug'] }], ...p }),
  ratings: ({ id }, p) => Rating.findAndCountAll({ where: { user_id: id }, paranoid: false, order: [['id', 'DESC']], ...p }),
  comments: ({ id }, p) => Comment.findAndCountAll({ where: { user_id: id }, paranoid: false, order: [['id', 'DESC']], ...p }),
  wallet: ({ id }, p) => WalletTransaction.findAndCountAll({ where: { user_id: id }, order: [['id', 'DESC']], ...p }),
  payments: ({ id }, p) => PaymentTransaction.findAndCountAll({ where: { user_id: id }, order: [['id', 'DESC']], ...p }),
  memberships: ({ id }, p) => SubscriptionHistory.findAndCountAll({ where: { user_id: id }, order: [['id', 'DESC']], ...p }),
  logins: ({ id }, p) => LoginAttempt.findAndCountAll({ where: { user_id: id }, order: [['id', 'DESC']], ...p }),
  sessions: ({ id }, p) => RefreshToken.findAndCountAll({ where: { user_id: id }, attributes: ['id', 'family_id', 'device_name', 'user_agent', 'ip', 'last_used_at', 'created_at', 'expires_at', 'revoked_at'], order: [['id', 'DESC']], ...p }),
  violations: ({ id }, p) => UserViolation.findAndCountAll({ where: { user_id: id }, order: [['id', 'DESC']], ...p }),
};
async function adminTab(id, tab, { limit, offset }) {
  if (!TABS[tab]) throw ApiError.badRequest(`tab phải thuộc: ${Object.keys(TABS).join(', ')}`);
  return TABS[tab]({ id }, { limit, offset });
}
module.exports = { me, updateProfile, setAvatar, deleteAccount, exportData, adminList, adminDetail, adminUpdate, setStatus, adminDelete, adminRestore, forceLogout, addNote, getNote, adminTab, assertCanManage, TAB_NAMES: Object.keys(TABS) };
