'use strict';
const { SystemSetting } = require('../../models');
const ApiError = require('../../utils/ApiError');
const cache = require('../../utils/cache');
const audit = require('../../services/audit.service');

// Registry of known settings: unknown keys are rejected. public=true => exposed by GET /settings/public.
const REGISTRY = {
  'site.name': { group: 'site', type: 'string', public: true, default: 'Reading Platform' },
  'site.description': { group: 'site', type: 'string', public: true, default: '' },
  'site.logo_url': { group: 'site', type: 'string', public: true, default: '' },
  'site.contact_email': { group: 'site', type: 'string', public: true, default: '' },
  'site.maintenance_mode': { group: 'site', type: 'boolean', public: true, default: false },
  'seo.title_template': { group: 'seo', type: 'string', public: true, default: '%s | Reading Platform' },
  'seo.default_description': { group: 'seo', type: 'string', public: true, default: '' },
  'seo.default_og_image': { group: 'seo', type: 'string', public: true, default: '' },
  'menu.header': { group: 'menu', type: 'json', public: true, default: [] },
  'menu.footer': { group: 'menu', type: 'json', public: true, default: [] },
  'email.from_name': { group: 'email', type: 'string', default: '' },
  'email.smtp_password': { group: 'email', type: 'string', secret: true, default: '' },
  'upload.max_image_mb': { group: 'upload', type: 'number', default: 10 },
  'reader.default_font_size': { group: 'reader', type: 'number', public: true, default: 18 },
  'reader.free_preview_chapters': { group: 'reader', type: 'number', public: true, default: 3 },
  'membership.trial_enabled': { group: 'membership', type: 'boolean', public: true, default: true },
  'membership.reminder_days': { group: 'membership', type: 'number', default: 3 },
  'payment.topup_min': { group: 'payment', type: 'number', public: true, default: 10000 },
  'payment.topup_max': { group: 'payment', type: 'number', public: true, default: 50000000 },
  'security.registration_open': { group: 'security', type: 'boolean', public: true, default: true },
  'security.comment_requires_approval': { group: 'security', type: 'boolean', default: false },
};
const parse = (spec, raw) => { if (raw === null || raw === undefined) return spec.default; if (spec.type === 'number') return Number(raw); if (spec.type === 'boolean') return raw === 'true'; if (spec.type === 'json') { try { return JSON.parse(raw); } catch { return spec.default; } } return raw; };
const serialize = (spec, v) => (spec.type === 'json' ? JSON.stringify(v) : String(v));
function check(spec, key, v) {
  const ok = (spec.type === 'number' && typeof v === 'number' && Number.isFinite(v)) || (spec.type === 'boolean' && typeof v === 'boolean') || (spec.type === 'string' && typeof v === 'string' && v.length <= 5000) || (spec.type === 'json' && typeof v === 'object');
  if (!ok) throw ApiError.validation([{ field: key, message: `Giá trị phải là ${spec.type}` }]);
}

async function all() {
  return cache.remember('settings:all', 30_000, async () => {
    const rows = await SystemSetting.findAll();
    const map = new Map(rows.map(r => [r.key_name, r.value]));
    return Object.fromEntries(Object.entries(REGISTRY).map(([k, spec]) => [k, parse(spec, map.get(k))]));
  });
}
const get = async key => (await all())[key];
async function publicSettings() { const a = await all(); return Object.fromEntries(Object.entries(REGISTRY).filter(([, s]) => s.public).map(([k]) => [k, a[k]])); }
async function adminView() {
  const a = await all();
  return Object.entries(REGISTRY).map(([key, s]) => ({ key, group: s.group, type: s.type, secret: Boolean(s.secret), value: s.secret ? (a[key] ? '********' : '') : a[key] }));
}
async function update(items, ctx) {
  const changed = [];
  for (const { key, value } of items) {
    const spec = REGISTRY[key];
    if (!spec) throw ApiError.badRequest(`Cấu hình không tồn tại: ${key}`);
    if (spec.secret && value === '********') continue;
    check(spec, key, value);
    const [row] = await SystemSetting.findOrCreate({ where: { key_name: key }, defaults: { key_name: key, group_name: spec.group, is_secret: Boolean(spec.secret), value: serialize(spec, value), updated_by: ctx.actorId } });
    if (row.value !== serialize(spec, value)) await row.update({ value: serialize(spec, value), updated_by: ctx.actorId });
    changed.push(spec.secret ? `${key}:[secret]` : key);
  }
  cache.clear('settings:');
  await audit.log(ctx, 'settings.update', 'settings', null, null, { keys: changed });
  return adminView();
}
module.exports = { REGISTRY, all, get, publicSettings, adminView, update };
