'use strict';
const { Op } = require('sequelize');
const { Coupon, CouponRedemption } = require('../models');
const ApiError = require('../utils/ApiError');

// pure: compute discount for a coupon
function computeDiscount(coupon, amount) {
  let d = coupon.type === 'percent' ? Math.floor((amount * Number(coupon.value)) / 100) : Number(coupon.value);
  if (coupon.max_discount) d = Math.min(d, Number(coupon.max_discount));
  return Math.max(0, Math.min(d, amount));
}

async function validate({ code, userId, appliesTo, amount }, t) {
  const coupon = await Coupon.findOne({ where: { code: String(code).trim().toUpperCase() }, transaction: t, lock: t ? t.LOCK.UPDATE : undefined });
  if (!coupon || !coupon.is_active) throw ApiError.badRequest('Mã giảm giá không tồn tại hoặc đã ngừng', undefined, 'COUPON_INVALID');
  const now = new Date();
  if ((coupon.starts_at && coupon.starts_at > now) || (coupon.ends_at && coupon.ends_at < now)) throw ApiError.badRequest('Mã giảm giá chưa/đã hết hiệu lực', undefined, 'COUPON_EXPIRED');
  if (coupon.applies_to !== 'all' && coupon.applies_to !== appliesTo) throw ApiError.badRequest('Mã không áp dụng cho giao dịch này', undefined, 'COUPON_NOT_APPLICABLE');
  if (amount < Number(coupon.min_amount)) throw ApiError.badRequest(`Đơn tối thiểu ${coupon.min_amount}`, undefined, 'COUPON_MIN_AMOUNT');
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) throw ApiError.badRequest('Mã đã hết lượt sử dụng', undefined, 'COUPON_EXHAUSTED');
  const used = await CouponRedemption.count({ where: { coupon_id: coupon.id, user_id: userId }, transaction: t });
  if (used >= coupon.per_user_limit) throw ApiError.badRequest('Bạn đã dùng hết lượt của mã này', undefined, 'COUPON_USER_LIMIT');
  return { coupon, discount: computeDiscount(coupon, amount) };
}

async function redeem({ coupon, userId, paymentId, discount }, t) {
  await CouponRedemption.create({ coupon_id: coupon.id, user_id: userId, payment_transaction_id: paymentId || null, discount_amount: discount }, { transaction: t });
  await coupon.increment('used_count', { by: 1, transaction: t });
}
async function release(paymentId, t) {
  const rows = await CouponRedemption.findAll({ where: { payment_transaction_id: paymentId }, transaction: t });
  for (const r of rows) {
    await Coupon.increment({ used_count: -1 }, { where: { id: r.coupon_id, used_count: { [Op.gt]: 0 } }, transaction: t });
    await r.destroy({ transaction: t });
  }
}
module.exports = { computeDiscount, validate, redeem, release };
