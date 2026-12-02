'use strict';
const { Op } = require('sequelize');
const { MembershipPlan, PlanBenefit, UserMembership, SubscriptionHistory, User, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { addDays } = require('../../utils/dates');
const { planTransition, finalPrice, resumeExpiry } = require('./membership.rules');
const wallet = require('../../services/wallet.service');
const couponSvc = require('../../services/coupon.service');
const notif = require('../../services/notification.service');
const audit = require('../../services/audit.service');

const planInclude = [{ model: PlanBenefit, as: 'benefits' }];
const NONE = { active: false, tier_level: 0, can_read_exclusive: false, can_read_paid: false, free_unlocks_remaining: 0, unlock_discount_percent: 0, device_limit: null, membership: null };

async function getActive(userId, { transaction, lock } = {}) {
  return UserMembership.findOne({
    where: { user_id: userId, status: 'active', expires_at: { [Op.gt]: new Date() } },
    include: [{ model: MembershipPlan, as: 'plan', paranoid: false }], order: [['expires_at', 'DESC']], transaction, lock: lock ? transaction.LOCK.UPDATE : undefined,
  });
}
async function entitlements(userId) {
  if (!userId) return NONE;
  const m = await getActive(userId);
  if (!m) return NONE;
  const p = m.plan;
  return {
    active: true, tier_level: p.tier_level, can_read_exclusive: p.can_read_exclusive, can_read_paid: p.can_read_paid, free_unlocks_remaining: m.free_unlocks_remaining,
    unlock_discount_percent: p.unlock_discount_percent, device_limit: p.device_limit, membership: m
  };
}

const history = (t, row) => SubscriptionHistory.create(row, { transaction: t });

// Activates / extends a membership inside transaction t. Returns the resulting UserMembership.
async function activate({ userId, plan, source = 'purchase', amount = 0, paymentId = null, createdBy = null, note = null, daysOverride }, t) {
  await User.findByPk(userId, { transaction: t, lock: t.LOCK.UPDATE }); // serialize concurrent activations per user
  const current = await getActive(userId, { transaction: t });
  const effective = daysOverride ? { ...plan.toJSON(), duration_days: daysOverride, id: plan.id } : plan;
  const tr = planTransition({ current, plan: effective });
  if (tr.action === 'downgrade_blocked') throw ApiError.conflict('Chỉ có thể hạ gói sau khi gói hiện tại hết hạn', 'DOWNGRADE_BLOCKED');

  let membership;
  if (tr.action === 'renew') {
    await current.update({ expires_at: tr.expires_at, free_unlocks_remaining: current.free_unlocks_remaining + plan.free_unlocks_per_cycle, payment_transaction_id: paymentId || current.payment_transaction_id }, { transaction: t });
    membership = current;
  } else {
    if (current) await current.update({ status: 'cancelled', cancelled_at: new Date() }, { transaction: t });
    membership = await UserMembership.create({
      user_id: userId, plan_id: plan.id, status: 'active', source, started_at: tr.starts_at, expires_at: tr.expires_at,
      free_unlocks_remaining: plan.free_unlocks_per_cycle, payment_transaction_id: paymentId
    }, { transaction: t });
  }
  const action = source === 'gift' ? 'gift' : tr.action === 'subscribe' ? 'subscribe' : tr.action;
  await history(t, { user_id: userId, user_membership_id: membership.id, plan_id: plan.id, from_plan_id: current && current.plan_id !== plan.id ? current.plan_id : null, action, amount, note, created_by: createdBy });
  await notif.notify(userId, { type: 'membership', title: `Gói ${plan.name} đã được kích hoạt`, body: `Hiệu lực đến ${tr.expires_at.toISOString().slice(0, 10)}`, link_url: '/membership' }, { transaction: t });
  return membership;
}

// ---- reader-facing ----
const listPlans = () => MembershipPlan.findAll({ where: { is_active: true }, include: planInclude, order: [['sort_order', 'ASC'], ['price', 'ASC']] });

/** Quote what buying `planId` would cost (proration + coupon) without charging. */
async function quote(userId, planId, couponCode, t) {
  const plan = await MembershipPlan.findOne({ where: { id: planId, is_active: true }, include: planInclude, transaction: t });
  if (!plan) throw ApiError.notFound('Gói không tồn tại hoặc đã ngừng bán');
  const current = await getActive(userId, { transaction: t });
  const tr = planTransition({ current, plan });
  if (tr.action === 'downgrade_blocked') throw ApiError.conflict('Chỉ có thể hạ gói sau khi gói hiện tại hết hạn', 'DOWNGRADE_BLOCKED');
  const afterCredit = Math.max(0, Number(plan.price) - tr.credit);
  let discount = 0; let coupon = null;
  if (couponCode) ({ coupon, discount } = await couponSvc.validate({ code: couponCode, userId, appliesTo: 'membership', amount: afterCredit }, t));
  return { plan, action: tr.action, credit: tr.credit, discount, coupon, total: finalPrice({ price: plan.price, discount, credit: tr.credit }), expires_at: tr.expires_at };
}

/** Pay with wallet (or free if credit/coupon covers everything). Gateway payments go through payment.service. */
async function subscribeWithWallet(userId, { plan_id, coupon_code }, ctx) {
  return sequelize.transaction(async t => {
    const q = await quote(userId, plan_id, coupon_code, t);
    if (q.total > 0) await wallet.spend({ userId, amount: q.total, refType: 'membership', refId: q.plan.id, description: `Mua gói ${q.plan.name}` }, t);
    const m = await activate({ userId, plan: q.plan, amount: q.total, createdBy: null }, t);
    if (q.coupon) await couponSvc.redeem({ coupon: q.coupon, userId, discount: q.discount }, t);
    return { membership: m, charged: q.total, action: q.action };
  }).then(async r => { await audit.log({ ...ctx, actorId: userId }, 'membership.subscribe', 'user_membership', r.membership.id, null, { plan_id, charged: r.charged }, { actorType: 'user' }); return r; });
}

async function startTrial(userId, planId) {
  return sequelize.transaction(async t => {
    const plan = await MembershipPlan.findOne({ where: { id: planId, is_active: true }, transaction: t });
    if (!plan || plan.trial_days <= 0) throw ApiError.badRequest('Gói không hỗ trợ dùng thử');
    const used = await UserMembership.count({ where: { user_id: userId, source: 'trial' }, transaction: t });
    if (used) throw ApiError.conflict('Bạn đã dùng thử trước đó', 'TRIAL_USED');
    if (await getActive(userId, { transaction: t })) throw ApiError.conflict('Bạn đang có membership còn hiệu lực');
    return activate({ userId, plan, source: 'trial', daysOverride: plan.trial_days }, t);
  });
}

async function current(userId) {
  const m = await getActive(userId);
  return m;
}
async function myHistory(userId, { page, limit, offset }) {
  return SubscriptionHistory.findAndCountAll({ where: { user_id: userId }, include: [{ model: MembershipPlan, as: 'plan', paranoid: false, attributes: ['id', 'name'] }], order: [['id', 'DESC']], limit, offset });
}
async function setAutoRenew(userId, value) {
  const m = await getActive(userId);
  if (!m) throw ApiError.notFound('Không có membership đang hoạt động');
  await m.update({ auto_renew: value, cancelled_at: value ? null : new Date() });
  await SubscriptionHistory.create({ user_id: userId, user_membership_id: m.id, plan_id: m.plan_id, action: value ? 'renew' : 'cancel', note: value ? 'Bật tự gia hạn' : 'Hủy tự gia hạn' });
  return m;
}
async function pause(userId) {
  return sequelize.transaction(async t => {
    const m = await getActive(userId, { transaction: t, lock: true });
    if (!m) throw ApiError.notFound('Không có membership đang hoạt động');
    if (m.source === 'trial') throw ApiError.badRequest('Không thể tạm dừng gói dùng thử');
    await m.update({ status: 'paused', paused_at: new Date() }, { transaction: t });
    await history(t, { user_id: userId, user_membership_id: m.id, plan_id: m.plan_id, action: 'pause' });
    return m;
  });
}
async function resume(userId) {
  return sequelize.transaction(async t => {
    const m = await UserMembership.findOne({ where: { user_id: userId, status: 'paused' }, transaction: t, lock: t.LOCK.UPDATE });
    if (!m) throw ApiError.notFound('Không có membership đang tạm dừng');
    await m.update({ status: 'active', expires_at: resumeExpiry(m.expires_at, m.paused_at), paused_at: null }, { transaction: t });
    await history(t, { user_id: userId, user_membership_id: m.id, plan_id: m.plan_id, action: 'resume' });
    return m;
  });
}

// ---- called by payment service when a gateway payment succeeded ----
async function activateFromPayment(payment, t) {
  const plan = await MembershipPlan.findByPk(payment.reference_id, { include: planInclude, transaction: t, paranoid: false });
  if (!plan) throw ApiError.notFound('Gói không còn tồn tại');
  return activate({ userId: payment.user_id, plan, amount: Number(payment.amount), paymentId: payment.id }, t);
}
async function cancelForRefund(payment, t) {
  const m = await UserMembership.findOne({ where: { payment_transaction_id: payment.id }, transaction: t, lock: t.LOCK.UPDATE });
  if (m && m.status !== 'cancelled') {
    await m.update({ status: 'cancelled', cancelled_at: new Date(), expires_at: new Date() }, { transaction: t });
    await history(t, { user_id: m.user_id, user_membership_id: m.id, plan_id: m.plan_id, action: 'refund', amount: Number(payment.amount) });
  }
}

// ---- jobs ----
async function expireDue() {
  const due = await UserMembership.findAll({ where: { status: 'active', expires_at: { [Op.lte]: new Date() } }, limit: 500 });
  for (const m of due) {
    await sequelize.transaction(async t => {
      await m.update({ status: 'expired' }, { transaction: t });
      await history(t, { user_id: m.user_id, user_membership_id: m.id, plan_id: m.plan_id, action: 'expire' });
      await notif.notify(m.user_id, { type: 'membership', title: 'Membership đã hết hạn', body: 'Gia hạn để tiếp tục nhận quyền lợi', link_url: '/membership' }, { transaction: t });
    });
  }
  return due.length;
}
async function remindExpiring(days = 3) {
  const { Notification } = require('../../models');
  const rows = await UserMembership.findAll({ where: { status: 'active', expires_at: { [Op.between]: [new Date(), addDays(new Date(), days)] } }, limit: 1000 });
  let n = 0;
  for (const m of rows) {
    const sent = await Notification.count({ where: { user_id: m.user_id, type: 'membership', title: 'Membership sắp hết hạn', created_at: { [Op.gt]: addDays(new Date(), -days) } } });
    if (sent) continue;
    await notif.notify(m.user_id, { type: 'membership', title: 'Membership sắp hết hạn', body: `Hết hạn ngày ${m.expires_at.toISOString().slice(0, 10)}`, link_url: '/membership' }, { email: true });
    n += 1;
  }
  return n;
}

// ---- admin ----
async function adminListPlans({ page, limit, offset }, { q, is_active }) {
  const where = {};
  if (q) where.name = { [Op.like]: `%${q}%` };
  if (is_active !== undefined) where.is_active = is_active;
  return MembershipPlan.findAndCountAll({ where, include: planInclude, order: [['sort_order', 'ASC'], ['id', 'ASC']], limit, offset, distinct: true });
}
async function adminSavePlan(id, data, ctx) {
  const { benefits, ...fields } = data;
  const { uniqueSlug } = require('../../utils/slug');
  return sequelize.transaction(async t => {
    let plan = id ? await MembershipPlan.findByPk(id, { transaction: t }) : null;
    if (id && !plan) throw ApiError.notFound();
    const before = plan && plan.toJSON();
    if (!plan) { fields.slug = await uniqueSlug(MembershipPlan, fields.name, { transaction: t }); plan = await MembershipPlan.create(fields, { transaction: t }); } else await plan.update(fields, { transaction: t });
    if (benefits) {
      await PlanBenefit.destroy({ where: { plan_id: plan.id }, transaction: t });
      await PlanBenefit.bulkCreate(benefits.map((label, i) => ({ plan_id: plan.id, label, sort_order: i })), { transaction: t });
    }
    await audit.log(ctx, id ? 'membership_plan.update' : 'membership_plan.create', 'membership_plan', plan.id, before, fields, { transaction: t });
    return MembershipPlan.findByPk(plan.id, { include: planInclude, transaction: t });
  });
}
async function adminDeletePlan(id, ctx) {
  const used = await UserMembership.count({ where: { plan_id: id, status: 'active' } });
  if (used) throw ApiError.conflict('Gói đang có thành viên hoạt động, hãy ngừng bán thay vì xóa', 'PLAN_IN_USE');
  const plan = await MembershipPlan.findByPk(id);
  if (!plan) throw ApiError.notFound();
  await plan.destroy();
  await audit.log(ctx, 'membership_plan.delete', 'membership_plan', id, plan, null);
}
async function adminListMembers({ page, limit, offset }, { status, plan_id, expiring_in_days, q }) {
  const where = {};
  if (status) where.status = status;
  if (plan_id) where.plan_id = plan_id;
  if (expiring_in_days) { where.status = 'active'; where.expires_at = { [Op.between]: [new Date(), addDays(new Date(), expiring_in_days)] }; }
  const userWhere = q ? { [Op.or]: [{ email: { [Op.like]: `%${q}%` } }, { display_name: { [Op.like]: `%${q}%` } }] } : undefined;
  return UserMembership.findAndCountAll({
    where, include: [{ model: MembershipPlan, as: 'plan', paranoid: false, attributes: ['id', 'name', 'tier_level'] },
    { model: User, as: 'user', attributes: ['id', 'email', 'display_name'], where: userWhere, required: Boolean(userWhere) }], order: [['expires_at', 'ASC']], limit, offset
  });
}
async function adminGift(userId, { plan_id, days, note }, ctx) {
  const plan = await MembershipPlan.findByPk(plan_id);
  if (!plan) throw ApiError.notFound('Gói không tồn tại');
  const m = await sequelize.transaction(t => activate({ userId, plan, source: 'gift', daysOverride: days, createdBy: ctx.actorId, note }, t));
  await audit.log(ctx, 'membership.gift', 'user', userId, null, { plan_id, days });
  return m;
}
async function adminExtend(userId, days, note, ctx) {
  return sequelize.transaction(async t => {
    const m = await getActive(userId, { transaction: t, lock: true });
    if (!m) throw ApiError.notFound('Người dùng không có membership đang hoạt động');
    const before = m.expires_at;
    await m.update({ expires_at: addDays(m.expires_at, days) }, { transaction: t });
    await history(t, { user_id: userId, user_membership_id: m.id, plan_id: m.plan_id, action: 'renew', note: note || `Admin gia hạn ${days} ngày`, created_by: ctx.actorId });
    await audit.log(ctx, 'membership.extend', 'user_membership', m.id, { expires_at: before }, { expires_at: m.expires_at }, { transaction: t });
    return m;
  });
}
async function adminCancel(userId, ctx) {
  return sequelize.transaction(async t => {
    const m = await getActive(userId, { transaction: t, lock: true });
    if (!m) throw ApiError.notFound('Không có membership đang hoạt động');
    await m.update({ status: 'cancelled', cancelled_at: new Date(), expires_at: new Date() }, { transaction: t });
    await history(t, { user_id: userId, user_membership_id: m.id, plan_id: m.plan_id, action: 'cancel', created_by: ctx.actorId, note: 'Admin hủy' });
    await audit.log(ctx, 'membership.cancel', 'user_membership', m.id, null, null, { transaction: t });
    return m;
  });
}
module.exports = {
  getActive, entitlements, listPlans, quote, subscribeWithWallet, startTrial, current, myHistory, setAutoRenew, pause, resume, activate,
  activateFromPayment, cancelForRefund, expireDue, remindExpiring, adminListPlans, adminSavePlan, adminDeletePlan, adminListMembers, adminGift, adminExtend, adminCancel
};
