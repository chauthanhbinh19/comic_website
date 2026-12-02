'use strict';
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, Role, RefreshToken, AuthToken, LoginAttempt, Wallet, sequelize } = require('../../models');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { sha256, randomToken, uuid } = require('../../utils/crypto');
const { addDays, addMinutes } = require('../../utils/dates');
const { signAccessToken } = require('../../middlewares/auth');
const mail = require('../../services/mail.service');
const audit = require('../../services/audit.service');
const membership = require('../membership/membership.service');

const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 8);
const safeUser = u => {
  const j = u.toJSON();
  delete j.password_hash; delete j.token_version; delete j.admin_note; delete j.google_id;
  return j;
};

async function readerRoleId(t) {
  const role = await Role.findOne({ where: { name: 'reader' }, transaction: t });
  if (!role) throw new Error('Role "reader" missing. Run: npm run db:seed');
  return role.id;
}

async function issueTokens(user, ctx, { familyId = uuid(), deviceName, t } = {}) {
  const refresh = randomToken();
  const row = await RefreshToken.create({
    user_id: user.id, token_hash: sha256(refresh), family_id: familyId, device_name: deviceName || null,
    user_agent: ctx.userAgent, ip: ctx.ip, expires_at: addDays(new Date(), env.jwt.refreshTtlDays), last_used_at: new Date(),
  }, { transaction: t });
  return { access_token: signAccessToken(user), refresh_token: refresh, refresh_id: row.id, family_id: familyId, expires_in: env.jwt.accessTtl };
}

async function enforceDeviceLimit(user, keepFamily, t) {
  const ent = await membership.entitlements(user.id);
  const limit = ent.device_limit || env.auth.defaultDeviceLimit;
  const rows = await RefreshToken.findAll({ where: { user_id: user.id, revoked_at: null, expires_at: { [Op.gt]: new Date() } }, order: [['created_at', 'ASC']], transaction: t });
  const families = [...new Set(rows.map(r => r.family_id))];
  const excess = families.length - limit;
  if (excess > 0) {
    const drop = families.filter(f => f !== keepFamily).slice(0, excess);
    await RefreshToken.update({ revoked_at: new Date() }, { where: { user_id: user.id, family_id: drop }, transaction: t });
  }
}

async function sendVerification(user) {
  const token = randomToken(32);
  await AuthToken.create({ user_id: user.id, type: 'email_verify', token_hash: sha256(token), expires_at: addDays(new Date(), 2) });
  await mail.verifyEmail(user.email, token);
}

async function register({ email, password, display_name, username }, ctx) {
  const dupe = await User.findOne({ where: { [Op.or]: [{ email }, ...(username ? [{ username }] : [])] }, paranoid: false });
  if (dupe) throw ApiError.conflict(dupe.email === email ? 'Email đã được sử dụng' : 'Tên đăng nhập đã được sử dụng', 'ALREADY_EXISTS');
  const hash = await bcrypt.hash(password, env.auth.bcryptRounds);
  const user = await sequelize.transaction(async t => {
    const u = await User.create({
      email, username: username || null, password_hash: hash, display_name: display_name || email.split('@')[0],
      role_id: await readerRoleId(t), status: env.auth.requireEmailVerification ? 'pending' : 'active',
    }, { transaction: t });
    await Wallet.create({ user_id: u.id }, { transaction: t });
    return u;
  });
  sendVerification(user).catch(() => { });
  await audit.log({ ...ctx, actorId: user.id }, 'auth.register', 'user', user.id, null, { email }, { actorType: 'user' });
  return safeUser(user);
}

async function recordAttempt(identifier, user, ctx, success, reason) {
  await LoginAttempt.create({ identifier, user_id: user ? user.id : null, ip: ctx.ip, success, reason: reason || null, user_agent: ctx.userAgent });
}
async function assertNotThrottled(identifier, ctx) {
  const since = addMinutes(new Date(), -env.auth.loginWindowMinutes);
  const fails = await LoginAttempt.count({ where: { success: false, created_at: { [Op.gt]: since }, [Op.or]: [{ identifier }, { ip: ctx.ip }] } });
  if (fails >= env.auth.maxLoginAttempts * (2)) throw ApiError.tooMany('Đăng nhập sai quá nhiều lần, thử lại sau ít phút', 'LOGIN_THROTTLED');
  const byId = await LoginAttempt.count({ where: { success: false, identifier, created_at: { [Op.gt]: since } } });
  if (byId >= env.auth.maxLoginAttempts) throw ApiError.tooMany('Tài khoản tạm thời bị giới hạn đăng nhập, thử lại sau ít phút', 'LOGIN_THROTTLED');
}
function assertAccountUsable(user) {
  if (user.status === 'banned') throw ApiError.forbidden('Tài khoản đã bị cấm', 'ACCOUNT_BANNED');
  if (user.status === 'locked' && (!user.locked_until || user.locked_until > new Date())) throw ApiError.forbidden(user.locked_reason || 'Tài khoản đang bị khóa', 'ACCOUNT_LOCKED');
  if (user.status === 'pending' && env.auth.requireEmailVerification) throw ApiError.forbidden('Vui lòng xác minh email trước khi đăng nhập', 'EMAIL_NOT_VERIFIED');
}

async function finishLogin(user, ctx, deviceName) {
  return sequelize.transaction(async t => {
    if (user.status === 'locked') await user.update({ status: 'active', locked_until: null, locked_reason: null }, { transaction: t }); // lock expired
    const tokens = await issueTokens(user, ctx, { deviceName, t });
    await user.update({ last_login_at: new Date(), last_login_ip: ctx.ip }, { transaction: t });
    await enforceDeviceLimit(user, tokens.family_id, t);
    return tokens;
  });
}

async function login({ identifier, password, device_name }, ctx) {
  const key = identifier.toLowerCase();
  await assertNotThrottled(key, ctx);
  const user = await User.findOne({ where: { [Op.or]: [{ email: key }, { username: identifier }] }, include: [{ model: Role, as: 'role', attributes: ['name', 'scope'] }] });
  const valid = await bcrypt.compare(password, user && user.password_hash ? user.password_hash : DUMMY_HASH);
  if (!user || !valid) { await recordAttempt(key, user, ctx, false, 'bad_credentials'); throw ApiError.unauthorized('Sai thông tin đăng nhập', 'INVALID_CREDENTIALS'); }
  try { assertAccountUsable(user); } catch (e) { await recordAttempt(key, user, ctx, false, e.code); throw e; }
  const tokens = await finishLogin(user, ctx, device_name);
  await recordAttempt(key, user, ctx, true);
  return { user: safeUser(user), ...tokens };
}

async function googleLogin({ id_token, device_name }, ctx) {
  if (!env.google.clientId) throw ApiError.unavailable('Chưa cấu hình đăng nhập Google', 'GOOGLE_NOT_CONFIGURED');
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(id_token)}`);
  if (!res.ok) throw ApiError.unauthorized('Google token không hợp lệ', 'INVALID_GOOGLE_TOKEN');
  const g = await res.json();
  if (g.aud !== env.google.clientId || String(g.email_verified) !== 'true' || !g.email) throw ApiError.unauthorized('Google token không hợp lệ', 'INVALID_GOOGLE_TOKEN');

  let user = await User.findOne({ where: { [Op.or]: [{ google_id: g.sub }, { email: g.email.toLowerCase() }] }, paranoid: false });
  if (user && user.deleted_at) throw ApiError.forbidden('Tài khoản đã bị xóa', 'ACCOUNT_DELETED');
  if (!user) {
    user = await sequelize.transaction(async t => {
      const u = await User.create({
        email: g.email.toLowerCase(), google_id: g.sub, display_name: g.name || g.email.split('@')[0], avatar_url: g.picture || null,
        role_id: await readerRoleId(t), status: 'active', email_verified_at: new Date()
      }, { transaction: t });
      await Wallet.create({ user_id: u.id }, { transaction: t });
      return u;
    });
  } else if (!user.google_id) await user.update({ google_id: g.sub, email_verified_at: user.email_verified_at || new Date() });
  assertAccountUsable(user);
  const tokens = await finishLogin(user, ctx, device_name);
  await recordAttempt(user.email, user, ctx, true, 'google');
  return { user: safeUser(user), ...tokens };
}

async function refresh(token, ctx) {
  const row = await RefreshToken.findOne({ where: { token_hash: sha256(token) } });
  if (!row) throw ApiError.unauthorized('Refresh token không hợp lệ', 'INVALID_REFRESH');
  if (row.revoked_at) { // reuse of a rotated token => treat as theft: kill the whole family
    await RefreshToken.update({ revoked_at: new Date() }, { where: { family_id: row.family_id, revoked_at: null } });
    throw ApiError.unauthorized('Phiên đăng nhập không còn hiệu lực', 'REFRESH_REUSED');
  }
  if (row.expires_at < new Date()) throw ApiError.unauthorized('Refresh token đã hết hạn', 'REFRESH_EXPIRED');
  const user = await User.findByPk(row.user_id);
  if (!user) throw ApiError.unauthorized();
  assertAccountUsable(user);
  return sequelize.transaction(async t => {
    const locked = await RefreshToken.findByPk(row.id, { transaction: t, lock: t.LOCK.UPDATE });
    if (locked.revoked_at) throw ApiError.unauthorized('Phiên đăng nhập không còn hiệu lực', 'REFRESH_REUSED');
    const tokens = await issueTokens(user, ctx, { familyId: row.family_id, deviceName: row.device_name, t });
    await locked.update({ revoked_at: new Date(), replaced_by_id: tokens.refresh_id }, { transaction: t });
    return tokens;
  });
}
async function logout(token) {
  if (!token) return;
  const row = await RefreshToken.findOne({ where: { token_hash: sha256(token) } });
  if (row) await RefreshToken.update({ revoked_at: new Date() }, { where: { family_id: row.family_id, revoked_at: null } });
}
// invalidates every access token (token_version) and every refresh token
async function logoutAll(userId) {
  await sequelize.transaction(async t => {
    await User.increment({ token_version: 1 }, { where: { id: userId }, transaction: t });
    await RefreshToken.update({ revoked_at: new Date() }, { where: { user_id: userId, revoked_at: null }, transaction: t });
  });
}

async function consumeToken(token, type, t) {
  const row = await AuthToken.findOne({ where: { token_hash: sha256(token), type }, transaction: t, lock: t ? t.LOCK.UPDATE : undefined });
  if (!row || row.used_at || row.expires_at < new Date()) throw ApiError.badRequest('Liên kết không hợp lệ hoặc đã hết hạn', undefined, 'INVALID_TOKEN');
  await row.update({ used_at: new Date() }, { transaction: t });
  return row;
}
async function verifyEmail(token) {
  return sequelize.transaction(async t => {
    const row = await consumeToken(token, 'email_verify', t);
    const user = await User.findByPk(row.user_id, { transaction: t });
    await user.update({ email_verified_at: new Date(), status: user.status === 'pending' ? 'active' : user.status }, { transaction: t });
  });
}
async function resendVerification(email) {
  const user = await User.findOne({ where: { email } });
  if (user && !user.email_verified_at) await sendVerification(user).catch(() => { });
}
async function forgotPassword(email) { // always succeeds from the caller's view (no account enumeration)
  const user = await User.findOne({ where: { email } });
  if (!user || user.status === 'banned') return;
  const token = randomToken(32);
  await AuthToken.create({ user_id: user.id, type: 'password_reset', token_hash: sha256(token), expires_at: addMinutes(new Date(), 30) });
  await mail.resetPassword(user.email, token);
}
async function resetPassword(token, password, ctx) {
  const userId = await sequelize.transaction(async t => {
    const row = await consumeToken(token, 'password_reset', t);
    const hash = await bcrypt.hash(password, env.auth.bcryptRounds);
    await User.update({ password_hash: hash }, { where: { id: row.user_id }, transaction: t });
    return row.user_id;
  });
  await logoutAll(userId);
  await audit.log({ ...ctx, actorId: userId }, 'auth.password_reset', 'user', userId, null, null, { actorType: 'user' });
}
async function changePassword(user, { current_password, new_password }, ctx) {
  if (!user.password_hash || !(await bcrypt.compare(current_password, user.password_hash))) throw ApiError.badRequest('Mật khẩu hiện tại không đúng', undefined, 'WRONG_PASSWORD');
  await user.update({ password_hash: await bcrypt.hash(new_password, env.auth.bcryptRounds) });
  await logoutAll(user.id);
  await audit.log({ ...ctx, actorId: user.id }, 'auth.password_change', 'user', user.id, null, null, { actorType: 'user' });
}

// ---- sessions ----
async function listSessions(userId, currentFamily) {
  const rows = await RefreshToken.findAll({
    where: { user_id: userId, revoked_at: null, expires_at: { [Op.gt]: new Date() } }, order: [['last_used_at', 'DESC']],
    attributes: ['id', 'family_id', 'device_name', 'user_agent', 'ip', 'last_used_at', 'created_at', 'expires_at']
  });
  const seen = new Set();
  return rows.filter(r => (seen.has(r.family_id) ? false : seen.add(r.family_id))).map(r => ({ ...r.toJSON(), current: r.family_id === currentFamily }));
}
async function revokeSession(userId, familyId) {
  const [n] = await RefreshToken.update({ revoked_at: new Date() }, { where: { user_id: userId, family_id: familyId, revoked_at: null } });
  if (!n) throw ApiError.notFound('Không tìm thấy phiên');
}
module.exports = { register, login, googleLogin, refresh, logout, logoutAll, verifyEmail, resendVerification, forgotPassword, resetPassword, changePassword, listSessions, revokeSession, safeUser };
