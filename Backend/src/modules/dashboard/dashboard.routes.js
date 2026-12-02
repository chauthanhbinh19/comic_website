'use strict';
const router = require('express').Router();
const svc = require('./dashboard.service');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { ok } = require('../../utils/response');

const rng = { from: { type: 'date' }, to: { type: 'date' } };
router.get('/overview', requirePermission('dashboard.view'), validate({ query: { ...rng, content_type: { type: 'enum', values: ['novel', 'light_novel', 'web_novel', 'manga', 'manhwa', 'manhua', 'comic', 'other'] }, status: { type: 'enum', values: ['ongoing', 'completed', 'hiatus', 'dropped'] } } }),
  async (req, res) => ok(res, await svc.overview(req.valid.query)));
router.get('/series/:metric', requirePermission('dashboard.view'), validate({ params: { metric: { type: 'enum', values: svc.SERIES_NAMES, required: true } }, query: { ...rng, interval: { type: 'enum', values: ['day', 'week', 'month', 'year'] } } }),
  async (req, res) => ok(res, await svc.series(req.valid.params.metric, req.valid.query)));

// flatten a report object into CSV rows for export
const toCsv = data => {
  const esc = v => { const s = v instanceof Date ? v.toISOString() : v === null || v === undefined ? '' : String(v); const t = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const blocks = Array.isArray(data) ? { data } : data;
  let out = '\uFEFF';
  for (const [name, val] of Object.entries(blocks)) {
    const rows = Array.isArray(val) ? val : val && typeof val === 'object' ? [val] : [{ value: val }];
    if (!rows.length) continue;
    const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
    out += `# ${name}\n${cols.join(',')}\n${rows.map(r => cols.map(c => esc(typeof r[c] === 'object' && !(r[c] instanceof Date) ? JSON.stringify(r[c]) : r[c])).join(',')).join('\n')}\n\n`;
  }
  return out;
};
router.get('/reports', requirePermission('report.view'), (req, res) => ok(res, svc.REPORT_NAMES));
router.get('/reports/:name', requirePermission('report.view'), validate({ params: { name: { type: 'enum', values: svc.REPORT_NAMES, required: true } }, query: { ...rng, format: { type: 'enum', values: ['json', 'csv'] } } }), async (req, res) => {
  const data = await svc.report(req.valid.params.name, req.valid.query);
  if (req.valid.query.format === 'csv') {
    if (!req.auth.permissions.has('report.export') && req.auth.role !== 'super_admin') throw require('../../utils/ApiError').forbidden('Thiếu quyền report.export');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', `attachment; filename="${req.valid.params.name}-report.csv"`);
    return res.send(toCsv(data));
  }
  return ok(res, data);
});
module.exports = router;
