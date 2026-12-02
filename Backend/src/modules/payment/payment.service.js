'use strict';
const { Op, fn, col } = require('sequelize');
const { PaymentTransaction, PaymentEvent, Refund, Invoice, Promotion, User, UserMembership, sequelize } = require('../../models');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { addMinutes } = require('../../utils/dates');
const { randomToken } = require('../../utils/crypto');
const providers = require('./providers');
const wallet = require('../../services/wallet.service');
const couponSvc = require('../../services/coupon.service');
const notif = require('../../services/notification.service');
const audit = require('../../services/audit.service');
const membership = require('../membership/membership.service');
const logger = require('../../utils/logger');

const TOPUP_MIN = 10_000; const TOPUP_MAX = 50_000_000;
const newCode = () => `PAY${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${randomToken(6).replace(/[-_]/g, 'X').toUpperCase()}`;

async function createRecord({ user, purpose, amount, provider, referenceType, referenceId, description, discount = 0, coupon, idempotencyKey, ctx }, t) {
  const payment = await PaymentTransaction.create({
    code: newCode(), user_id: user.id, purpose, provider, amount, discount_amount: discount, status: 'pending', idempotency_key: idempotencyKey || null,
    reference_type: referenceType || null, reference_id: referenceId || null, description, ip: ctx.ip, expires_at: addMinutes(new Date(), env.payment.expireMinutes),
    coupon_id: coupon ? coupon.id : null,
  }, { transaction: t });
  if (coupon) await couponSvc.redeem({ coupon, userId: user.id, paymentId: payment.id, discount }, t);
  return payment;
}
// asks the gateway for a checkout URL; the payment is marked failed if that call fails
async function checkout(payment, ctx) {
  try {
    const { pay_url } = await providers.get(payment.provider).createCheckout(payment, ctx);
    return { payment, pay_url };
  } catch (e) {
    await sequelize.transaction(async t => { await payment.update({ status: 'failed', failure_reason: String(e.code || e.message).slice(0, 250) }, { transaction: t }); await couponSvc.release(payment.id, t); });
    throw e;
  }
}
async function existingByKey(userId, key) {
  if (!key) return null;
  const p = await PaymentTransaction.findOne({ where: { idempotency_key: `${userId}:${key}` } });
  return p;
}

async function createTopup(user, { amount, provider }, ctx, idempotencyKey) {
  if (!Number.isInteger(amount) || amount < TOPUP_MIN || amount > TOPUP_MAX) throw ApiError.badRequest(`Số tiền nạp từ ${TOPUP_MIN} đến ${TOPUP_MAX}`, undefined, 'INVALID_AMOUNT');
  providers.get(provider);
  const dupe = await existingByKey(user.id, idempotencyKey);
  if (dupe) return { payment: dupe, pay_url: null, duplicate: true };
  const payment = await sequelize.transaction(t => createRecord({ user, purpose: 'topup', amount, provider, description: 'Nạp tiền vào ví', idempotencyKey: idempotencyKey && `${user.id}:${idempotencyKey}`, ctx }, t));
  return checkout(payment, ctx);
}
async function createMembershipPayment(user, { plan_id, provider, coupon_code }, ctx, idempotencyKey) {
  providers.get(provider);
  const dupe = await existingByKey(user.id, idempotencyKey);
  if (dupe) return { payment: dupe, pay_url: null, duplicate: true };
  const payment = await sequelize.transaction(async t => {
    const q = await membership.quote(user.id, plan_id, coupon_code, t);
    if (q.total <= 0) throw ApiError.badRequest('Tổng tiền bằng 0, hãy dùng thanh toán bằng ví để kích hoạt ngay', undefined, 'USE_WALLET_FLOW');
    return createRecord({
      user, purpose: 'membership', amount: q.total, provider, referenceType: 'membership_plan', referenceId: q.plan.id, description: `Mua gói ${q.plan.name}`,
      discount: q.discount + q.credit, coupon: q.coupon, idempotencyKey: idempotencyKey && `${user.id}:${idempotencyKey}`, ctx
    }, t);
  });
  return checkout(payment, ctx);
}

// ---------- effects of a successful payment (inside the settlement transaction) ----------
async function applyPurpose(payment, t) {
  if (payment.purpose === 'topup') {
    await wallet.applyEntry({ userId: payment.user_id, type: 'topup', amount: Number(payment.amount), refType: 'payment', refId: payment.id, paymentId: payment.id, idempotencyKey: `payment:${payment.id}:topup`, description: `Nạp tiền ${payment.code}` }, t);
    const now = new Date();
    const promo = await Promotion.findOne({ where: { type: 'topup_bonus', is_active: true, starts_at: { [Op.lte]: now }, ends_at: { [Op.gte]: now } }, order: [['bonus_percent', 'DESC']], transaction: t });
    if (promo && promo.bonus_percent > 0) {
      const bonus = Math.floor((Number(payment.amount) * promo.bonus_percent) / 100);
      if (bonus > 0) await wallet.applyEntry({ userId: payment.user_id, type: 'gift', balanceType: 'promo', amount: bonus, refType: 'promotion', refId: promo.id, paymentId: payment.id, idempotencyKey: `payment:${payment.id}:bonus`, description: `Thưởng nạp ${promo.name}` }, t);
    }
  } else if (payment.purpose === 'membership') {
    try { await membership.activateFromPayment(payment, t); } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      // state changed since checkout (e.g. downgrade now blocked): never lose the customer's money -> credit wallet
      logger.warn('membership activation failed after payment; crediting wallet', { payment: payment.code, code: e.code });
      await wallet.applyEntry({ userId: payment.user_id, type: 'refund', amount: Number(payment.amount), refType: 'payment', refId: payment.id, paymentId: payment.id, idempotencyKey: `payment:${payment.id}:fallback`, description: `Hoàn về ví do không kích hoạt được gói (${e.code})` }, t);
    }
  }
  await Invoice.findOrCreate({ where: { code: `INV-${payment.code}` }, defaults: { code: `INV-${payment.code}`, user_id: payment.user_id, payment_transaction_id: payment.id, amount: Number(payment.amount), status: 'issued', issued_at: new Date() }, transaction: t });
  await notif.notify(payment.user_id, { type: 'payment', title: 'Thanh toán thành công', body: `${payment.description} - ${Number(payment.amount).toLocaleString('vi-VN')}đ`, link_url: `/payments/${payment.code}` }, { transaction: t });
}

/**
 * Gateway callback (IPN/webhook). Order of checks matters:
 *  1. signature  2. payment exists  3. amount matches  4. event not seen before (idempotency)  5. settle under row lock.
 * Nothing is credited unless the gateway signature verifies.
 */
async function handleCallback(providerName, req) {
  const provider = providers.get(providerName);
  const parsed = provider.parse(req);
  const record = (extra = {}) => PaymentEvent.create({ provider: providerName, event_id: parsed.eventId || `unknown:${randomToken(8)}`, signature_valid: parsed.valid, payload: (parsed.payload || '').slice(0, 20000), ...extra });

  if (!parsed.valid) { await PaymentEvent.create({ provider: providerName, event_id: `invalid:${randomToken(10)}`, signature_valid: false, payload: (parsed.payload || '').slice(0, 20000), error: 'bad signature' }).catch(() => { }); return provider.reply('invalid'); }
  const payment = await PaymentTransaction.findOne({ where: { code: String(parsed.code || ''), provider: providerName } });
  if (!payment) { await record({ error: 'payment not found' }).catch(() => { }); return provider.reply('not_found'); }
  if (Number(payment.amount) !== Number(parsed.amount)) { await record({ payment_transaction_id: payment.id, error: `amount mismatch expected ${payment.amount} got ${parsed.amount}` }).catch(() => { }); return provider.reply('bad_amount'); }
  try { await record({ payment_transaction_id: payment.id }); } catch (e) {
    if (e.name === 'SequelizeUniqueConstraintError') return provider.reply('duplicate'); // same callback delivered twice
    throw e;
  }
  const outcome = await sequelize.transaction(async t => {
    const p = await PaymentTransaction.findByPk(payment.id, { transaction: t, lock: t.LOCK.UPDATE });
    if (['succeeded', 'refunded', 'partially_refunded'].includes(p.status)) return 'already';
    if (parsed.success) {
      if (!['pending', 'processing', 'expired'].includes(p.status)) return 'already';
      await p.update({ status: 'succeeded', provider_txn_id: parsed.providerTxnId, paid_at: new Date(), failure_reason: null }, { transaction: t });
      await applyPurpose(p, t);
      return 'ok';
    }
    if (p.status === 'pending') {
      await p.update({ status: 'failed', provider_txn_id: parsed.providerTxnId, failure_reason: parsed.failureReason }, { transaction: t });
      await couponSvc.release(p.id, t);
      await notif.notify(p.user_id, { type: 'payment', title: 'Thanh toán không thành công', body: p.description, link_url: `/payments/${p.code}` }, { transaction: t });
    }
    return 'ok';
  });
  await PaymentEvent.update({ processed_at: new Date() }, { where: { provider: providerName, event_id: parsed.eventId } });
  return provider.reply(outcome);
}

// display-only verification of the browser return URL (never changes state)
async function verifyReturn(providerName, req) {
  const parsed = providers.get(providerName).parse(req);
  const payment = parsed.code ? await PaymentTransaction.findOne({ where: { code: String(parsed.code) }, attributes: ['code', 'status', 'amount', 'purpose', 'paid_at'] }) : null;
  return { signature_valid: parsed.valid, gateway_success: parsed.valid && parsed.success, payment };
}

// ---------- user queries ----------
const listMine = async (userId, { limit, offset }, { status, purpose }) => PaymentTransaction.findAndCountAll({
  where: { user_id: userId, ...(status && { status }), ...(purpose && { purpose }) },
  attributes: { exclude: ['ip', 'idempotency_key'] }, order: [['id', 'DESC']], limit, offset
});
async function getMine(userId, code) {
  const p = await PaymentTransaction.findOne({ where: { code, user_id: userId }, attributes: { exclude: ['ip', 'idempotency_key'] }, include: [{ model: Refund, as: 'refunds' }] });
  if (!p) throw ApiError.notFound('Không tìm thấy giao dịch');
  const invoice = await Invoice.findOne({ where: { payment_transaction_id: p.id } });
  return { ...p.toJSON(), invoice };
}
async function cancelMine(userId, code) {
  return sequelize.transaction(async t => {
    const p = await PaymentTransaction.findOne({ where: { code, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!p) throw ApiError.notFound();
    if (p.status !== 'pending') throw ApiError.conflict('Chỉ hủy được giao dịch đang chờ', 'NOT_CANCELLABLE');
    await p.update({ status: 'cancelled' }, { transaction: t });
    await couponSvc.release(p.id, t);
    return p;
  });
}
const myInvoices = (userId, { limit, offset }) => Invoice.findAndCountAll({ where: { user_id: userId }, include: [{ model: PaymentTransaction, as: 'payment', attributes: ['code', 'purpose', 'provider', 'description'] }], order: [['id', 'DESC']], limit, offset });

// ---------- jobs ----------
async function expirePending() {
  const rows = await PaymentTransaction.findAll({ where: { status: 'pending', expires_at: { [Op.lt]: new Date() } }, limit: 500 });
  for (const r of rows) {
    await sequelize.transaction(async t => {
      const p = await PaymentTransaction.findByPk(r.id, { transaction: t, lock: t.LOCK.UPDATE });
      if (p.status !== 'pending') return;
      await p.update({ status: 'expired' }, { transaction: t });
      await couponSvc.release(p.id, t);
    });
  }
  return rows.length;
}

// ---------- admin ----------
function adminWhere(f) {
  const where = {};
  for (const k of ['status', 'purpose', 'provider', 'user_id']) if (f[k]) where[k] = f[k];
  if (f.code) where.code = { [Op.like]: `${f.code}%` };
  if (f.from || f.to) where.created_at = { ...(f.from && { [Op.gte]: f.from }), ...(f.to && { [Op.lte]: f.to }) };
  if (f.min_amount || f.max_amount) where.amount = { ...(f.min_amount && { [Op.gte]: f.min_amount }), ...(f.max_amount && { [Op.lte]: f.max_amount }) };
  return where;
}
const adminList = (p, f) => PaymentTransaction.findAndCountAll({ where: adminWhere(f), include: [{ model: User, as: 'user', attributes: ['id', 'email', 'display_name'] }], order: [['id', 'DESC']], limit: p.limit, offset: p.offset });
async function adminDetail(id) {
  const p = await PaymentTransaction.findByPk(id, { include: [{ model: User, as: 'user', attributes: ['id', 'email', 'display_name'] }, { model: Refund, as: 'refunds' }] });
  if (!p) throw ApiError.notFound();
  const [events, invoice] = await Promise.all([PaymentEvent.findAll({ where: { payment_transaction_id: id }, order: [['id', 'ASC']] }), Invoice.findOne({ where: { payment_transaction_id: id } })]);
  return { payment: p, events, invoice };
}
const csvCell = v => { const s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` : s; };
async function* exportRows(filters) {
  const COLS = ['code', 'user_id', 'purpose', 'provider', 'provider_txn_id', 'amount', 'discount_amount', 'currency', 'status', 'refunded_amount', 'paid_at', 'created_at'];
  yield `${COLS.join(',')}\n`;
  let lastId = 0;
  for (; ;) {
    const rows = await PaymentTransaction.findAll({ where: { ...adminWhere(filters), id: { [Op.gt]: lastId } }, order: [['id', 'ASC']], limit: 2000, raw: true });
    if (!rows.length) break;
    lastId = rows[rows.length - 1].id;
    for (const r of rows) yield `${COLS.map(c => csvCell(r[c])).join(',')}\n`;
  }
}

/**
 * Refund. topup: wallet money is clawed back (fails if already spent) and refunded at the gateway manually;
 * membership/chapter: refunded into the wallet immediately (to='wallet') or queued for manual gateway refund (to='provider').
 */
async function refund(paymentId, { amount, reason, to = 'wallet' }, ctx) {
  const result = await sequelize.transaction(async t => {
    const p = await PaymentTransaction.findByPk(paymentId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!p) throw ApiError.notFound();
    if (!['succeeded', 'partially_refunded'].includes(p.status)) throw ApiError.conflict('Giao dịch không ở trạng thái có thể hoàn tiền', 'NOT_REFUNDABLE');
    const refundable = Number(p.amount) - Number(p.refunded_amount);
    const value = amount || refundable;
    if (value <= 0 || value > refundable) throw ApiError.badRequest(`Số tiền hoàn tối đa ${refundable}`, undefined, 'INVALID_AMOUNT');
    if (p.purpose === 'topup' && to === 'wallet') throw ApiError.badRequest('Giao dịch nạp tiền chỉ hoàn về cổng thanh toán (to=provider)', undefined, 'INVALID_REFUND_TARGET');
    const row = await Refund.create({ payment_transaction_id: p.id, amount: value, reason, status: to === 'wallet' ? 'completed' : 'approved', requested_by: ctx.actorId, processed_by: ctx.actorId, processed_at: to === 'wallet' ? new Date() : null }, { transaction: t });
    if (p.purpose === 'topup') {
      await wallet.applyEntry({ userId: p.user_id, type: 'reversal', amount: -value, refType: 'refund', refId: row.id, paymentId: p.id, idempotencyKey: `refund:${row.id}`, description: `Hoàn tiền nạp ${p.code}: ${reason || ''}`, createdBy: ctx.actorId }, t);
    } else if (to === 'wallet') {
      await wallet.applyEntry({ userId: p.user_id, type: 'refund', amount: value, refType: 'refund', refId: row.id, paymentId: p.id, idempotencyKey: `refund:${row.id}`, description: `Hoàn tiền ${p.code}: ${reason || ''}`, createdBy: ctx.actorId }, t);
    }
    const total = Number(p.refunded_amount) + value;
    await p.update({ refunded_amount: total, status: total >= Number(p.amount) ? 'refunded' : 'partially_refunded' }, { transaction: t });
    if (p.purpose === 'membership' && total >= Number(p.amount)) await membership.cancelForRefund(p, t);
    await notif.notify(p.user_id, { type: 'payment', title: 'Giao dịch đã được hoàn tiền', body: `${value.toLocaleString('vi-VN')}đ - ${p.code}`, link_url: `/payments/${p.code}` }, { transaction: t });
    return row;
  });
  await audit.log(ctx, 'payment.refund', 'payment', paymentId, null, { amount, reason, to });
  return result;
}
async function completeRefund(refundId, providerRefundId, ctx) {
  const r = await Refund.findByPk(refundId);
  if (!r) throw ApiError.notFound();
  if (r.status !== 'approved') throw ApiError.conflict('Yêu cầu hoàn tiền không ở trạng thái chờ xử lý');
  await r.update({ status: 'completed', provider_refund_id: providerRefundId, processed_at: new Date(), processed_by: ctx.actorId });
  await audit.log(ctx, 'payment.refund_complete', 'refund', refundId, null, { providerRefundId });
  return r;
}
const listRefunds = ({ limit, offset }, { status }) => Refund.findAndCountAll({ where: status ? { status } : {}, order: [['id', 'DESC']], limit, offset });

// reconciliation: payments the DB says succeeded but whose money-side effects are missing (should always be empty)
async function reconcile({ from, to }) {
  const range = { from: from || new Date(Date.now() - 7 * 86400000), to: to || new Date() };
  const missingTopup = await sequelize.query(
    `SELECT p.id, p.code, p.amount FROM payment_transactions p WHERE p.purpose='topup' AND p.status IN ('succeeded','partially_refunded','refunded') AND p.paid_at BETWEEN :from AND :to
       AND NOT EXISTS (SELECT 1 FROM wallet_transactions w WHERE w.payment_transaction_id = p.id AND w.type='topup')`, { replacements: range, type: 'SELECT' });
  const missingMembership = await sequelize.query(
    `SELECT p.id, p.code, p.amount FROM payment_transactions p WHERE p.purpose='membership' AND p.status IN ('succeeded','partially_refunded') AND p.paid_at BETWEEN :from AND :to
       AND NOT EXISTS (SELECT 1 FROM user_memberships m WHERE m.payment_transaction_id = p.id)
       AND NOT EXISTS (SELECT 1 FROM wallet_transactions w WHERE w.payment_transaction_id = p.id AND w.type='refund')`, { replacements: range, type: 'SELECT' });
  const stuckPending = await PaymentTransaction.findAll({ where: { status: 'pending', created_at: { [Op.lt]: addMinutes(new Date(), -(env.payment.expireMinutes + 10)) } }, attributes: ['id', 'code', 'amount', 'provider', 'created_at'], limit: 200 });
  const totals = await PaymentTransaction.findAll({ where: { created_at: { [Op.between]: [range.from, range.to] } }, attributes: ['status', [fn('COUNT', col('id')), 'count'], [fn('COALESCE', fn('SUM', col('amount')), 0), 'amount']], group: ['status'], raw: true });
  return { range, totals, missing_topup_credit: missingTopup, missing_membership_activation: missingMembership, stuck_pending: stuckPending };
}
void UserMembership;
module.exports = {
  createTopup, createMembershipPayment, handleCallback, verifyReturn, listMine, getMine, cancelMine, myInvoices, expirePending, adminList, adminDetail, exportRows,
  refund, completeRefund, listRefunds, reconcile, applyPurpose, providers
};
