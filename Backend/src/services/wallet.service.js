'use strict';
const { Wallet, WalletTransaction, User, sequelize } = require('../models');
const ApiError = require('../utils/ApiError');
const audit = require('./audit.service');

const FIELD = { main: 'balance', promo: 'promo_balance', points: 'points' };
const MAX_AMOUNT = 100_000_000_000;

async function getOrCreateWallet(userId, t) {
  const [w] = await Wallet.findOrCreate({ where: { user_id: userId }, defaults: { user_id: userId }, transaction: t });
  return w;
}
const lockWallet = async (userId, t) => {
  await getOrCreateWallet(userId, t);
  return Wallet.findOne({ where: { user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
};

/**
 * Single entry point for ANY balance change. Must run inside a DB transaction `t`.
 * amount is signed (+credit / -debit). Wallet row is locked (SELECT ... FOR UPDATE) so concurrent calls serialize.
 * idempotencyKey makes retries safe: the same key returns the original entry untouched.
 */
async function applyEntry({ userId, type, balanceType = 'main', amount, refType, refId, paymentId, idempotencyKey, description, createdBy, allowNegative = false }, t) {
  if (!t) throw new Error('applyEntry requires a transaction');
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > MAX_AMOUNT) throw ApiError.badRequest('Số tiền không hợp lệ', undefined, 'INVALID_AMOUNT');
  const field = FIELD[balanceType];
  if (!field) throw ApiError.badRequest('Loại số dư không hợp lệ');

  if (idempotencyKey) {
    const dup = await WalletTransaction.findOne({ where: { idempotency_key: idempotencyKey }, transaction: t });
    if (dup) return { entry: dup, duplicate: true };
  }
  const wallet = await lockWallet(userId, t);
  if (amount < 0 && wallet.status === 'frozen') throw ApiError.forbidden('Ví đang bị khóa giao dịch', 'WALLET_FROZEN');

  const before = Number(wallet[field]);
  const after = before + amount;
  if (after < 0 && !allowNegative) throw new ApiError(402, 'INSUFFICIENT_BALANCE', 'Số dư không đủ', { required: -amount, available: before });
  await wallet.update({ [field]: after, version: wallet.version + 1 }, { transaction: t });
  const entry = await WalletTransaction.create({
    wallet_id: wallet.id, user_id: userId, type, balance_type: balanceType, amount, balance_before: before, balance_after: after,
    reference_type: refType || null, reference_id: refId || null, payment_transaction_id: paymentId || null,
    idempotency_key: idempotencyKey || null, description: description || null, created_by: createdBy || null,
  }, { transaction: t });
  return { entry, duplicate: false };
}

/** Spend `amount` using promo balance first, then main balance. Returns the ledger entries. */
async function spend({ userId, amount, refType, refId, idempotencyKey, description }, t) {
  const wallet = await lockWallet(userId, t);
  if (wallet.status === 'frozen') throw ApiError.forbidden('Ví đang bị khóa giao dịch', 'WALLET_FROZEN');
  const promo = Number(wallet.promo_balance);
  const main = Number(wallet.balance);
  if (promo + main < amount) throw new ApiError(402, 'INSUFFICIENT_BALANCE', 'Số dư không đủ', { required: amount, available: promo + main });
  const fromPromo = Math.min(promo, amount);
  const fromMain = amount - fromPromo;
  const entries = [];
  if (fromPromo) entries.push((await applyEntry({ userId, type: 'spend', balanceType: 'promo', amount: -fromPromo, refType, refId, idempotencyKey: idempotencyKey && `${idempotencyKey}:promo`, description }, t)).entry);
  if (fromMain) entries.push((await applyEntry({ userId, type: 'spend', balanceType: 'main', amount: -fromMain, refType, refId, idempotencyKey: idempotencyKey && `${idempotencyKey}:main`, description }, t)).entry);
  return entries;
}

async function getWallet(userId) {
  const w = await getOrCreateWallet(userId);
  return w;
}
async function ledger(userId, { page, limit, offset }, { type, balance_type, from, to }) {
  const { Op } = require('sequelize');
  const where = { user_id: userId };
  if (type) where.type = type;
  if (balance_type) where.balance_type = balance_type;
  if (from || to) where.created_at = { ...(from && { [Op.gte]: from }), ...(to && { [Op.lte]: to }) };
  return WalletTransaction.findAndCountAll({ where, order: [['id', 'DESC']], limit, offset });
}

// ---- admin ----
async function adminAdjust(userId, { amount, balance_type = 'main', type = 'adjust', reason }, ctx) {
  if (!['adjust', 'gift', 'reward'].includes(type)) throw ApiError.badRequest('Loại điều chỉnh không hợp lệ');
  const user = await User.findByPk(userId);
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');
  const res = await sequelize.transaction(t => applyEntry({ userId, type, balanceType: balance_type, amount, refType: 'admin', description: reason, createdBy: ctx.actorId }, t));
  await audit.log(ctx, 'wallet.adjust', 'wallet', userId, null, { amount, balance_type, type, reason });
  return res.entry;
}
async function setStatus(userId, status, ctx) {
  const w = await getOrCreateWallet(userId);
  const before = w.status;
  await w.update({ status });
  await audit.log(ctx, 'wallet.status', 'wallet', userId, { status: before }, { status });
  return w;
}
module.exports = { getOrCreateWallet, applyEntry, spend, getWallet, ledger, adminAdjust, setStatus, lockWallet };
