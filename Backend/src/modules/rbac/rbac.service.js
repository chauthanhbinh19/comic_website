'use strict';
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { Role, Permission, RolePermission, User, Wallet, sequelize } = require('../../models');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { clearPermissionCache } = require('../../middlewares/auth');
const authSvc = require('../auth/auth.service');

async function actorRole(ctx) {
  const u = await User.findByPk(ctx.actorId, { include: [{ model: Role, as: 'role', include: [{ model: Permission, as: 'permissions' }] }] });
  return u.role;
}
const isSuper = r => r.name === 'super_admin';
const permissionsOf = r => new Set(r.permissions.map(p => p.code));

const listPermissions = () => Permission.findAll({ order: [['module', 'ASC'], ['code', 'ASC']] });
const listRoles = ({ scope } = {}) => Role.findAll({ where: scope ? { scope } : {}, include: [{ model: Permission, as: 'permissions', attributes: ['code'], through: { attributes: [] } }], order: [['level', 'DESC']] });
async function getRole(id) { const r = await Role.findByPk(id, { include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }] }); if (!r) throw ApiError.notFound(); return r; }

// A staff member may only create/edit roles strictly below their own level and may only grant permissions they hold themselves.
async function assertGrantable(actor, permissions, level) {
  if (isSuper(actor)) return;
  if (level >= actor.level) throw ApiError.forbidden('Không thể tạo/sửa vai trò có cấp bằng hoặc cao hơn cấp của bạn', 'INSUFFICIENT_LEVEL');
  const mine = permissionsOf(actor);
  const bad = permissions.filter(p => !mine.has(p));
  if (bad.length) throw ApiError.forbidden(`Không thể cấp quyền bạn không có: ${bad.join(', ')}`, 'ESCALATION_BLOCKED');
}
async function setPermissions(role, codes, t) {
  const perms = await Permission.findAll({ where: { code: codes }, transaction: t });
  if (perms.length !== new Set(codes).size) throw ApiError.badRequest('Có quyền không tồn tại');
  await RolePermission.destroy({ where: { role_id: role.id }, transaction: t });
  await RolePermission.bulkCreate(perms.map(p => ({ role_id: role.id, permission_id: p.id })), { transaction: t });
}
async function createRole(data, ctx) {
  const actor = await actorRole(ctx);
  await assertGrantable(actor, data.permissions, data.level);
  const role = await sequelize.transaction(async t => {
    const r = await Role.create({ name: data.name, display_name: data.display_name, description: data.description, scope: 'admin', level: data.level, is_system: false }, { transaction: t });
    await setPermissions(r, data.permissions, t);
    return r;
  });
  await audit.log(ctx, 'role.create', 'role', role.id, null, data);
  return getRole(role.id);
}
async function updateRole(id, data, ctx) {
  const role = await getRole(id);
  const actor = await actorRole(ctx);
  if (role.name === 'super_admin') throw ApiError.forbidden('Không thể sửa Super Admin');
  if (!isSuper(actor) && role.level >= actor.level) throw ApiError.forbidden('Không đủ cấp quyền', 'INSUFFICIENT_LEVEL');
  const perms = data.permissions || role.permissions.map(p => p.code);
  await assertGrantable(actor, perms, data.level ?? role.level);
  const before = { ...role.toJSON() };
  await sequelize.transaction(async t => {
    const { permissions, ...fields } = data;
    if (role.is_system) delete fields.name;
    await role.update(fields, { transaction: t });
    if (permissions) await setPermissions(role, permissions, t);
  });
  clearPermissionCache();
  await audit.log(ctx, 'role.update', 'role', id, before, data);
  return getRole(id);
}
async function deleteRole(id, ctx) {
  const role = await getRole(id);
  if (role.is_system) throw ApiError.forbidden('Không thể xóa vai trò hệ thống');
  if (await User.count({ where: { role_id: id }, paranoid: false })) throw ApiError.conflict('Vai trò đang được gán cho tài khoản', 'ROLE_IN_USE');
  await sequelize.transaction(async t => { await RolePermission.destroy({ where: { role_id: id }, transaction: t }); await role.destroy({ transaction: t }); });
  clearPermissionCache();
  await audit.log(ctx, 'role.delete', 'role', id, role, null);
}

// ---------- staff accounts ----------
async function createStaff({ email, password, display_name, role_id }, ctx) {
  const actor = await actorRole(ctx);
  const role = await Role.findByPk(role_id);
  if (!role || role.scope !== 'admin') throw ApiError.badRequest('Vai trò không hợp lệ');
  if (!isSuper(actor) && role.level >= actor.level) throw ApiError.forbidden('Không thể tạo tài khoản có cấp bằng hoặc cao hơn bạn', 'INSUFFICIENT_LEVEL');
  if (await User.count({ where: { email }, paranoid: false })) throw ApiError.conflict('Email đã tồn tại');
  const user = await sequelize.transaction(async t => {
    const u = await User.create({ email, display_name, role_id, password_hash: await bcrypt.hash(password, env.auth.bcryptRounds), status: 'active', email_verified_at: new Date() }, { transaction: t });
    await Wallet.create({ user_id: u.id }, { transaction: t });
    return u;
  });
  await audit.log(ctx, 'staff.create', 'user', user.id, null, { email, role_id });
  return authSvc.safeUser(user);
}
async function changeStaffRole(userId, roleId, ctx) {
  const actor = await actorRole(ctx);
  if (userId === ctx.actorId) throw ApiError.forbidden('Không thể tự đổi vai trò của mình', 'SELF_ACTION');
  const user = await User.findByPk(userId, { include: [{ model: Role, as: 'role' }] });
  const role = await Role.findByPk(roleId);
  if (!user || !role) throw ApiError.notFound();
  if (!isSuper(actor) && (user.role.level >= actor.level || role.level >= actor.level)) throw ApiError.forbidden('Không đủ cấp quyền', 'INSUFFICIENT_LEVEL');
  const before = user.role_id;
  await sequelize.transaction(async t => {
    await user.update({ role_id: roleId }, { transaction: t });
    await User.increment({ token_version: 1 }, { where: { id: userId }, transaction: t }); // force re-login with new permissions
  });
  await audit.log(ctx, 'staff.role_change', 'user', userId, { role_id: before }, { role_id: roleId });
  return authSvc.safeUser(await User.findByPk(userId));
}
async function listStaff() { return null; }
void listStaff; void Op;
module.exports = { listPermissions, listRoles, getRole, createRole, updateRole, deleteRole, createStaff, changeStaffRole };
