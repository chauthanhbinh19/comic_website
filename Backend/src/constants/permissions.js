'use strict';
// Single source of truth for permissions & default roles. Seeded into DB by src/seeders.
const MODULES = {
  book: ['view', 'create', 'update', 'delete', 'publish'],
  chapter: ['view', 'create', 'update', 'delete', 'publish'],
  author: ['view', 'create', 'update', 'delete'],
  category: ['view', 'create', 'update', 'delete'],
  tag: ['view', 'create', 'update', 'delete'],
  user: ['view', 'update', 'lock', 'delete', 'note'],
  staff: ['view', 'create', 'update', 'delete'],
  role: ['view', 'manage'],
  membership: ['view', 'manage', 'gift'],
  wallet: ['view', 'adjust', 'freeze'],
  payment: ['view', 'refund', 'export'],
  coupon: ['view', 'manage'],
  promotion: ['view', 'manage'],
  moderation: ['view', 'handle'],
  notification: ['view', 'manage'],
  cms: ['view', 'manage'],
  settings: ['view', 'manage'],
  report: ['view', 'export'],
  dashboard: ['view'],
  system: ['view', 'manage'],
  audit: ['view'],
};

const ALL = Object.entries(MODULES).flatMap(([m, acts]) => acts.map(a => `${m}.${a}`));
const pick = (...mods) => ALL.filter(p => mods.some(m => p.startsWith(`${m}.`)));

const ROLES = [
  { name: 'super_admin', display_name: 'Super Admin', scope: 'admin', level: 100, is_system: true, permissions: ALL },
  { name: 'admin', display_name: 'Quản trị viên', scope: 'admin', level: 90, is_system: true,
    permissions: ALL.filter(p => !p.startsWith('role.') && !p.startsWith('staff.') && p !== 'system.manage') },
  { name: 'editor', display_name: 'Biên tập viên', scope: 'admin', level: 60, is_system: true,
    permissions: [...pick('book', 'chapter', 'author', 'category', 'tag'), 'cms.view', 'cms.manage', 'dashboard.view'] },
  { name: 'moderator', display_name: 'Kiểm duyệt viên', scope: 'admin', level: 50, is_system: true,
    permissions: [...pick('moderation'), 'user.view', 'user.lock', 'book.view', 'chapter.view', 'dashboard.view'] },
  { name: 'finance', display_name: 'Kế toán', scope: 'admin', level: 50, is_system: true,
    permissions: [...pick('payment', 'wallet', 'coupon', 'report'), 'membership.view', 'user.view', 'dashboard.view'] },
  { name: 'support', display_name: 'Hỗ trợ khách hàng', scope: 'admin', level: 40, is_system: true,
    permissions: ['user.view', 'user.note', 'payment.view', 'wallet.view', 'membership.view', 'moderation.view', 'dashboard.view'] },
  { name: 'reader', display_name: 'Độc giả', scope: 'reader', level: 0, is_system: true, permissions: [] },
];

module.exports = { MODULES, ALL, ROLES };
