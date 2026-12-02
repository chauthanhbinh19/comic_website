'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('PaymentTransaction', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    code: { type: DataTypes.STRING(64), allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    purpose: { type: DataTypes.ENUM('topup', 'membership', 'chapter', 'other'), allowNull: false },
    provider: { type: DataTypes.ENUM('vnpay', 'momo', 'zalopay', 'stripe', 'manual'), allowNull: false },
    provider_txn_id: { type: DataTypes.STRING(128), allowNull: true },
    amount: { type: DataTypes.BIGINT, allowNull: false },
    discount_amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    currency: { type: DataTypes.STRING(8), allowNull: false, defaultValue: 'VND' },
    status: { type: DataTypes.ENUM('pending', 'processing', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded', 'partially_refunded'), allowNull: false, defaultValue: 'pending' },
    idempotency_key: { type: DataTypes.STRING(128), allowNull: true },
    reference_type: { type: DataTypes.STRING(32), allowNull: true },
    reference_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    description: { type: DataTypes.STRING(255), allowNull: true },
    ip: { type: DataTypes.STRING(64), allowNull: true },
    paid_at: { type: DataTypes.DATE, allowNull: true },
    expires_at: { type: DataTypes.DATE, allowNull: true },
    failure_reason: { type: DataTypes.STRING(255), allowNull: true },
    refunded_amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    coupon_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'payment_transactions', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
