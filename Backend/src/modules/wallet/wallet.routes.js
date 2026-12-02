'use strict';
const me = require('express').Router();
const admin = require('express').Router();
const svc = require('../../services/wallet.service');
const { validate, idParam } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { ok, paged } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');

const ledgerQ = { type: { type: 'enum', values: ['topup', 'spend', 'refund', 'gift', 'adjust', 'reward', 'reversal'] }, balance_type: { type: 'enum', values: ['main', 'promo', 'points'] }, from: { type: 'date' }, to: { type: 'date' }, page: { type: 'integer' }, limit: { type: 'integer' } };
me.get('/', async (req, res) => ok(res, await svc.getWallet(req.user.id)));
me.get('/transactions', validate({ query: ledgerQ }), async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.ledger(req.user.id, p, req.valid.query), p.page, p.limit); });

const uid = { userId: idParam.id };
admin.get('/:userId', requirePermission('wallet.view'), validate({ params: uid }), async (req, res) => ok(res, await svc.getWallet(req.valid.params.userId)));
admin.get('/:userId/transactions', requirePermission('wallet.view'), validate({ params: uid, query: ledgerQ }), async (req, res) => { const p = parsePagination(req.valid.query); paged(res, await svc.ledger(req.valid.params.userId, p, req.valid.query), p.page, p.limit); });
admin.post('/:userId/adjust', requirePermission('wallet.adjust'), validate({
  params: uid, body: {
    amount: { type: 'integer', required: true, min: -100000000, max: 100000000 }, balance_type: { type: 'enum', values: ['main', 'promo', 'points'] },
    type: { type: 'enum', values: ['adjust', 'gift', 'reward'] }, reason: { type: 'string', required: true, minLength: 3, maxLength: 255 }
  }
}),
  async (req, res) => ok(res, await svc.adminAdjust(req.valid.params.userId, req.valid.body, req.ctx)));
admin.post('/:userId/status', requirePermission('wallet.freeze'), validate({ params: uid, body: { status: { type: 'enum', values: ['active', 'frozen'], required: true } } }),
  async (req, res) => ok(res, await svc.setStatus(req.valid.params.userId, req.valid.body.status, req.ctx)));
module.exports = { me, admin };
