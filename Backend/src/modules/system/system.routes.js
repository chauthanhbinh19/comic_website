'use strict';
const pub = require('express').Router();
const admin = require('express').Router();
const os = require('os');
const { sequelize, ChapterImage, Chapter } = require('../../models');
const audit = require('../../services/audit.service');
const scheduler = require('../../jobs/scheduler');
const cache = require('../../utils/cache');
const metrics = require('../../middlewares/metrics');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { ok, paged } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');
const { LoginAttempt } = require('../../models');

// liveness + readiness (used by load balancers / k8s)
pub.get('/health', (req, res) => ok(res, { status: 'ok', uptime: Math.round(process.uptime()) }));
pub.get('/health/ready', async (req, res) => {
  const t0 = Date.now();
  try { await sequelize.query('SELECT 1'); ok(res, { status: 'ready', db_ms: Date.now() - t0 }); } catch (e) { res.status(503).json({ success: false, error: { code: 'DB_DOWN', message: 'Database unavailable' } }); }
});

admin.get('/overview', requirePermission('system.view'), async (req, res) => {
  const mem = process.memoryUsage();
  const [[dbv], [size], imgs] = await Promise.all([
    sequelize.query('SELECT VERSION() v', { type: 'SELECT' }),
    sequelize.query('SELECT ROUND(SUM(data_length + index_length)/1024/1024,1) mb FROM information_schema.tables WHERE table_schema = DATABASE()', { type: 'SELECT' }),
    ChapterImage.findOne({ attributes: [[sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('size_bytes')), 0), 'bytes'], [sequelize.fn('COUNT', sequelize.col('id')), 'files']], raw: true }),
  ]);
  const pool = sequelize.connectionManager.pool;
  ok(res, {
    node: process.version, platform: `${os.platform()} ${os.release()}`, uptime_seconds: Math.round(process.uptime()), memory_mb: { rss: Math.round(mem.rss / 1048576), heap_used: Math.round(mem.heapUsed / 1048576) },
    load_avg: os.loadavg(), database: { version: dbv.v, size_mb: Number(size.mb), pool: pool ? { size: pool.size, available: pool.available, using: pool.using, waiting: pool.waiting } : null },
    storage: { chapter_images: Number(imgs.files), chapter_image_bytes: Number(imgs.bytes) }, cache: cache.stats()
  });
});
admin.get('/metrics', requirePermission('system.view'), (req, res) => ok(res, metrics.snapshot()));
admin.get('/jobs', requirePermission('system.view'), (req, res) => ok(res, scheduler.status()));
admin.post('/jobs/:name/run', requirePermission('system.manage'), validate({ params: { name: { type: 'enum', values: scheduler.names, required: true } } }), async (req, res) => {
  await scheduler.trigger(req.valid.params.name); await audit.log(req.ctx, 'system.job_run', 'job', req.valid.params.name); ok(res, scheduler.status()[req.valid.params.name]);
});
admin.post('/cache/clear', requirePermission('system.manage'), async (req, res) => { cache.clear(); await audit.log(req.ctx, 'system.cache_clear', 'cache'); ok(res, { cleared: true }); });
admin.get('/audit-logs', requirePermission('audit.view'), validate({ query: { actor_id: { type: 'integer' }, entity_type: { type: 'string', maxLength: 64 }, entity_id: { type: 'string', maxLength: 64 }, action: { type: 'string', maxLength: 64 }, from: { type: 'date' }, to: { type: 'date' }, page: { type: 'integer' }, limit: { type: 'integer' } } }),
  async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await audit.list(p, req.valid.query), p.page, p.limit); });
admin.get('/security-logs', requirePermission('audit.view'), validate({ query: { success: { type: 'boolean' }, ip: { type: 'string', maxLength: 64 }, identifier: { type: 'string', maxLength: 191 }, page: { type: 'integer' }, limit: { type: 'integer' } } }), async (req, res) => {
  const p = parsePagination(req.valid.query); const where = {};
  for (const k of ['success', 'ip', 'identifier']) if (req.valid.query[k] !== undefined) where[k] = req.valid.query[k];
  paged(res, await LoginAttempt.findAndCountAll({ where, order: [['id', 'DESC']], limit: p.limit, offset: p.offset }), p.page, p.limit);
});
void Chapter;
module.exports = { pub, admin };
