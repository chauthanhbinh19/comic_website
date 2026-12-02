'use strict';
const svc = require('./membership.service');
const payments = require('../payment/payment.service');
const { ok, created, paged, noContent } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');

const wrap = (res, out, p) => paged(res, out, p.page, p.limit);
exports.plans = async (req, res) => ok(res, await svc.listPlans());
exports.current = async (req, res) => ok(res, { membership: await svc.current(req.user.id), entitlements: (({ membership, ...e }) => e)(await svc.entitlements(req.user.id)) });
exports.history = async (req, res) => { const p = parsePagination(req.valid.query); wrap(res, await svc.myHistory(req.user.id, p), p); };
exports.quote = async (req, res) => {
  const q = await svc.quote(req.user.id, req.valid.body.plan_id, req.valid.body.coupon_code);
  ok(res, { plan_id: q.plan.id, action: q.action, price: Number(q.plan.price), proration_credit: q.credit, coupon_discount: q.discount, total: q.total, expires_at: q.expires_at });
};
exports.subscribeWallet = async (req, res) => created(res, await svc.subscribeWithWallet(req.user.id, req.valid.body, req.ctx));
exports.subscribeGateway = async (req, res) => created(res, await payments.createMembershipPayment(req.user, { ...req.valid.body, provider: req.valid.body.provider }, req.ctx));
exports.trial = async (req, res) => created(res, await svc.startTrial(req.user.id, req.valid.body.plan_id));
exports.autoRenew = async (req, res) => ok(res, await svc.setAutoRenew(req.user.id, req.valid.body.auto_renew));
exports.pause = async (req, res) => ok(res, await svc.pause(req.user.id));
exports.resume = async (req, res) => ok(res, await svc.resume(req.user.id));
// admin
exports.adminPlans = async (req, res) => { const p = parsePagination(req.valid.query); wrap(res, await svc.adminListPlans(p, req.valid.query), p); };
exports.planCreate = async (req, res) => created(res, await svc.adminSavePlan(null, req.valid.body, req.ctx));
exports.planUpdate = async (req, res) => ok(res, await svc.adminSavePlan(req.valid.params.id, req.valid.body, req.ctx));
exports.planDelete = async (req, res) => { await svc.adminDeletePlan(req.valid.params.id, req.ctx); noContent(res); };
exports.members = async (req, res) => { const p = parsePagination(req.valid.query); wrap(res, await svc.adminListMembers(p, req.valid.query), p); };
exports.gift = async (req, res) => created(res, await svc.adminGift(req.valid.params.userId, req.valid.body, req.ctx));
exports.extend = async (req, res) => ok(res, await svc.adminExtend(req.valid.params.userId, req.valid.body.days, req.valid.body.note, req.ctx));
exports.cancel = async (req, res) => ok(res, await svc.adminCancel(req.valid.params.userId, req.ctx));
