'use strict';
const me = require('express').Router();
const admin = require('express').Router();
const webhooks = require('express').Router();
const svc = require('./payment.service');
const providers = require('./providers');
const { validate, idParam } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { rateLimit } = require('../../middlewares/rateLimit');
const { ok, created, paged, noContent } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');
const { Transform } = require('stream');
void Transform;

const PROVIDERS = ['vnpay', 'momo', 'zalopay', 'stripe'];
const idem = req => (req.headers['idempotency-key'] ? String(req.headers['idempotency-key']).slice(0, 100) : undefined);
const pg = { page: { type: 'integer' }, limit: { type: 'integer' } };

// ---- reader ----
me.get('/providers', (req, res) => ok(res, providers.available()));
me.post('/topup', rateLimit({ windowMs: 60_000, max: 10 }), validate({ body: { amount: { type: 'integer', required: true, min: 1 }, provider: { type: 'enum', values: PROVIDERS, required: true } } }),
  async (req, res) => created(res, await svc.createTopup(req.user, req.valid.body, req.ctx, idem(req))));
me.post('/membership', rateLimit({ windowMs: 60_000, max: 10 }), validate({ body: { plan_id: { type: 'integer', required: true, min: 1 }, provider: { type: 'enum', values: PROVIDERS, required: true }, coupon_code: { type: 'string', maxLength: 64 } } }),
  async (req, res) => created(res, await svc.createMembershipPayment(req.user, req.valid.body, req.ctx, idem(req))));
me.get('/', validate({ query: { status: { type: 'enum', values: ['pending', 'processing', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded', 'partially_refunded'] }, purpose: { type: 'enum', values: ['topup', 'membership', 'chapter', 'other'] }, ...pg } }),
  async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.listMine(req.user.id, p, req.valid.query), p.page, p.limit); });
me.get('/invoices', validate({ query: pg }), async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.myInvoices(req.user.id, p), p.page, p.limit); });
me.get('/return/:provider', validate({ params: { provider: { type: 'enum', values: ['vnpay', 'momo'], required: true } } }), async (req, res) => ok(res, await svc.verifyReturn(req.valid.params.provider, req)));
me.get('/:code', validate({ params: { code: { type: 'string', required: true, maxLength: 64 } } }), async (req, res) => ok(res, await svc.getMine(req.user.id, req.valid.params.code)));
me.post('/:code/cancel', validate({ params: { code: { type: 'string', required: true, maxLength: 64 } } }), async (req, res) => { await svc.cancelMine(req.user.id, req.valid.params.code); noContent(res); });

// ---- admin ----
const filters = {
  status: { type: 'enum', values: ['pending', 'processing', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded', 'partially_refunded'] }, purpose: { type: 'enum', values: ['topup', 'membership', 'chapter', 'other'] },
  provider: { type: 'enum', values: PROVIDERS }, user_id: { type: 'integer' }, code: { type: 'string', maxLength: 64 }, from: { type: 'date' }, to: { type: 'date' }, min_amount: { type: 'integer' }, max_amount: { type: 'integer' }
};
admin.get('/', requirePermission('payment.view'), validate({ query: { ...filters, ...pg } }), async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.adminList(p, req.valid.query), p.page, p.limit); });
admin.get('/export.csv', requirePermission('payment.export'), validate({ query: filters }), async (req, res) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', `attachment; filename="payments-${Date.now()}.csv"`);
  res.write('\uFEFF');
  for await (const chunk of svc.exportRows(req.valid.query)) res.write(chunk);
  res.end();
});
admin.get('/reconcile', requirePermission('payment.view'), validate({ query: { from: { type: 'date' }, to: { type: 'date' } } }), async (req, res) => ok(res, await svc.reconcile(req.valid.query)));
admin.get('/refunds', requirePermission('payment.view'), validate({ query: { status: { type: 'enum', values: ['requested', 'approved', 'rejected', 'completed', 'failed'] }, ...pg } }), async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.listRefunds(p, req.valid.query), p.page, p.limit); });
admin.post('/refunds/:id/complete', requirePermission('payment.refund'), validate({ params: idParam, body: { provider_refund_id: { type: 'string', required: true, maxLength: 128 } } }), async (req, res) => ok(res, await svc.completeRefund(req.valid.params.id, req.valid.body.provider_refund_id, req.ctx)));
admin.get('/:id', requirePermission('payment.view'), validate({ params: idParam }), async (req, res) => ok(res, await svc.adminDetail(req.valid.params.id)));
admin.post('/:id/refund', requirePermission('payment.refund'), validate({ params: idParam, body: { amount: { type: 'integer', min: 1 }, reason: { type: 'string', required: true, minLength: 3, maxLength: 255 }, to: { type: 'enum', values: ['wallet', 'provider'] } } }),
  async (req, res) => created(res, await svc.refund(req.valid.params.id, req.valid.body, req.ctx)));

// ---- webhooks (no auth: authenticity = provider signature) ----
const hook = name => async (req, res) => {
  const r = await svc.handleCallback(name, req);
  res.status(r.status);
  if (r.body === undefined) res.end(); else res.json(r.body);
};
const hookLimit = rateLimit({ windowMs: 60_000, max: 600 });
webhooks.get('/vnpay', hookLimit, hook('vnpay')); // VNPay IPN is a GET
webhooks.post('/momo', hookLimit, hook('momo'));
module.exports = { me, admin, webhooks };
