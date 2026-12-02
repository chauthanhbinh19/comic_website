'use strict';
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User, Role, Permission } = require('../models');

const permCache = new Map(); // role_id -> { perms:Set, level, exp }
const PERM_TTL = 60_000;

async function loadRoleInfo(roleId) {
  const hit = permCache.get(roleId);
  if (hit && hit.exp > Date.now()) return hit;
  const role = await Role.findByPk(roleId, { include: [{ model: Permission, as: 'permissions', attributes: ['code'], through: { attributes: [] } }] });
  const info = {
    name: role.name, scope: role.scope, level: role.level,
    perms: new Set(role.permissions.map(p => p.code)), exp: Date.now() + PERM_TTL,
  };
  permCache.set(roleId, info);
  return info;
}
const clearPermissionCache = () => permCache.clear();

const signAccessToken = user =>
  jwt.sign({ sub: user.id, tv: user.token_version, rid: user.role_id }, env.jwt.accessSecret, { expiresIn: env.jwt.accessTtl, algorithm: 'HS256' });

function bearer(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}

async function resolve(req, { required }) {
  const token = bearer(req);
  if (!token) { if (required) throw ApiError.unauthorized(); return; }
  let payload;
  try { payload = jwt.verify(token, env.jwt.accessSecret, { algorithms: ['HS256'] }); } catch (e) {
    if (!required) return;
    throw ApiError.unauthorized(e.name === 'TokenExpiredError' ? 'Access token đã hết hạn' : 'Token không hợp lệ', e.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN');
  }
  const user = await User.findByPk(payload.sub);
  if (!user || user.token_version !== payload.tv) { if (required) throw ApiError.unauthorized('Phiên đăng nhập không còn hiệu lực', 'SESSION_REVOKED'); return; }
  if (user.status === 'banned') throw ApiError.forbidden('Tài khoản đã bị cấm', 'ACCOUNT_BANNED');
  if (user.status === 'locked' && (!user.locked_until || user.locked_until > new Date())) throw ApiError.forbidden('Tài khoản đang bị khóa', 'ACCOUNT_LOCKED');
  if (user.status === 'pending' && env.auth.requireEmailVerification) throw ApiError.forbidden('Vui lòng xác minh email', 'EMAIL_NOT_VERIFIED');
  const info = await loadRoleInfo(user.role_id);
  req.user = user;
  req.auth = { role: info.name, scope: info.scope, level: info.level, permissions: info.perms };
  req.ctx.actorId = user.id;
}

const authenticate = async (req, res, next) => { await resolve(req, { required: true }); next(); };
authenticate.authRequired = true;
const optionalAuth = async (req, res, next) => { await resolve(req, { required: false }); next(); };

// Admin area gate: must belong to an admin-scoped role.
const requireStaff = (req, res, next) => {
  if (req.auth.scope !== 'admin') throw ApiError.forbidden('Chỉ dành cho quản trị viên');
  next();
};

const hasPermission = (req, code) => req.auth && (req.auth.role === 'super_admin' || req.auth.permissions.has(code));
const requirePermission = (...codes) => {
  const mw = (req, res, next) => {
    if (!req.auth) throw ApiError.unauthorized();
    if (req.auth.scope !== 'admin') throw ApiError.forbidden();
    if (!codes.some(c => hasPermission(req, c))) throw ApiError.forbidden(`Thiếu quyền: ${codes.join(' hoặc ')}`, 'MISSING_PERMISSION');
    next();
  };
  mw.permissions = codes; mw.authRequired = true;
  return mw;
};

module.exports = { authenticate, optionalAuth, requireStaff, requirePermission, hasPermission, signAccessToken, clearPermissionCache, bearer };
