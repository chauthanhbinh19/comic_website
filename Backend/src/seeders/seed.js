'use strict';
// Idempotent seed: permissions, system roles, role->permission links, and (optionally) the first Super Admin.
//   npm run db:seed          (ADMIN_EMAIL / ADMIN_PASSWORD env vars create the first super admin if none exists)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Permission, Role, RolePermission, User, Wallet, sequelize } = require('../models');
const { ALL, ROLES } = require('../constants/permissions');

async function seed() {
  await sequelize.transaction(async t => {
    const existing = new Map((await Permission.findAll({ transaction: t })).map(p => [p.code, p]));
    for (const code of ALL) {
      const [module_, action] = code.split('.');
      if (!existing.has(code)) existing.set(code, await Permission.create({ code, module: module_, description: `${module_}: ${action}` }, { transaction: t }));
    }
    for (const def of ROLES) {
      const [role] = await Role.findOrCreate({ where: { name: def.name }, defaults: { display_name: def.display_name, scope: def.scope, level: def.level, is_system: true }, transaction: t });
      // system roles are re-synced from code; custom roles are never touched
      await role.update({ display_name: def.display_name, scope: def.scope, level: def.level, is_system: true }, { transaction: t });
      await RolePermission.destroy({ where: { role_id: role.id }, transaction: t });
      await RolePermission.bulkCreate(def.permissions.map(code => ({ role_id: role.id, permission_id: existing.get(code).id })), { transaction: t });
    }
  });
  console.log(`permissions: ${ALL.length}, system roles: ${ROLES.length}`);

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  const superRole = await Role.findOne({ where: { name: 'super_admin' } });
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters');
    if (await User.count({ where: { role_id: superRole.id }, paranoid: false })) console.log('super admin already exists, skipped');
    else {
      await sequelize.transaction(async t => {
        const u = await User.create({ email: ADMIN_EMAIL.toLowerCase(), display_name: 'Super Admin', role_id: superRole.id, status: 'active', email_verified_at: new Date(),
          password_hash: await bcrypt.hash(ADMIN_PASSWORD, Number(process.env.BCRYPT_ROUNDS || 12)) }, { transaction: t });
        await Wallet.create({ user_id: u.id }, { transaction: t });
      });
      console.log(`super admin created: ${ADMIN_EMAIL}`);
    }
  } else console.log('ADMIN_EMAIL/ADMIN_PASSWORD not set: no admin account created');
}
seed().then(() => sequelize.close()).catch(e => { console.error('seed failed:', e.message); process.exit(1); });
