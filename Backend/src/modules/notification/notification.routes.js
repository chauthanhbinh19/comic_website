'use strict';
const me = require('express').Router();
const admin = require('express').Router();
const svc = require('../../services/notification.service');
const { validate, idParam } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { ok, created, paged, noContent } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');

me.get('/', validate({ query: { unread: { type: 'boolean' }, type: { type: 'enum', values: svc.TYPES }, page: { type: 'integer' }, limit: { type: 'integer' } } }), async (req, res) => {
  const p = parsePagination(req.valid.query); const out = await svc.list(req.user.id, p, req.valid.query);
  res.json({ success: true, data: out.rows, meta: { page: p.page, limit: p.limit, total: out.count, unread_count: out.unread_count } });
});
me.post('/read-all', async (req, res) => { await svc.markAllRead(req.user.id); noContent(res); });
me.get('/preferences', async (req, res) => ok(res, await svc.getPreferences(req.user.id)));
me.put('/preferences', validate({ body: { items: { type: 'array', required: true, max: 20, items: { type: 'object', props: { type: { type: 'enum', values: svc.TYPES, required: true }, in_app: { type: 'boolean' }, email: { type: 'boolean' }, push: { type: 'boolean' } } } } } }),
  async (req, res) => ok(res, await svc.setPreferences(req.user.id, req.valid.body.items)));
// Server-Sent Events: realtime delivery (single instance; use Redis pub/sub to fan out across instances)
me.get('/stream', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write(': connected\n\n');
  const key = `user:${req.user.id}`;
  const onMsg = m => res.write(`event: notification\ndata: ${JSON.stringify(m)}\n\n`);
  svc.bus.on(key, onMsg);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => { clearInterval(ping); svc.bus.off(key, onMsg); });
});
me.post('/:id/read', validate({ params: idParam }), async (req, res) => { await svc.markRead(req.user.id, req.valid.params.id); noContent(res); });
me.delete('/:id', validate({ params: idParam }), async (req, res) => { await svc.remove(req.user.id, req.valid.params.id); noContent(res); });

const camp = {
  title: { type: 'string', required: true, maxLength: 255 }, body: { type: 'string', maxLength: 5000 }, type: { type: 'enum', values: svc.TYPES }, link_url: { type: 'string', maxLength: 500 },
  audience: { type: 'enum', values: ['all', 'members', 'free', 'users'] }, channels: { type: 'string', maxLength: 64, pattern: /^(in_app|email|push)(,(in_app|email|push))*$/ }, scheduled_at: { type: 'date' },
  send_now: { type: 'boolean' }, user_ids: { type: 'array', max: 5000, items: { type: 'integer', min: 1 } }
};
admin.get('/campaigns', requirePermission('notification.view'), validate({ query: { status: { type: 'enum', values: ['draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled'] }, page: { type: 'integer' }, limit: { type: 'integer' } } }),
  async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.listCampaigns(p, req.valid.query), p.page, p.limit); });
admin.post('/campaigns', requirePermission('notification.manage'), validate({ body: camp }), async (req, res) => {
  const { user_ids, ...data } = req.valid.body;
  if (data.audience === 'users' && !(user_ids || []).length) throw require('../../utils/ApiError').validation([{ field: 'user_ids', message: 'Cần danh sách người nhận' }]);
  created(res, await svc.createCampaign(data, req.ctx, user_ids));
});
admin.post('/campaigns/:id/send', requirePermission('notification.manage'), validate({ params: idParam }), async (req, res) => ok(res, await svc.sendCampaign(req.valid.params.id)));
admin.post('/campaigns/:id/cancel', requirePermission('notification.manage'), validate({ params: idParam }), async (req, res) => { await svc.cancelCampaign(req.valid.params.id); noContent(res); });
module.exports = { me, admin };
