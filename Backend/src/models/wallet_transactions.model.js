'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('WalletTransaction', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    wallet_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    type: { type: DataTypes.ENUM('topup', 'spend', 'refund', 'gift', 'adjust', 'reward', 'reversal'), allowNull: false },
    balance_type: { type: DataTypes.ENUM('main', 'promo', 'points'), allowNull: false, defaultValue: 'main' },
    amount: { type: DataTypes.BIGINT, allowNull: false },
    balance_before: { type: DataTypes.BIGINT, allowNull: false },
    balance_after: { type: DataTypes.BIGINT, allowNull: false },
    reference_type: { type: DataTypes.STRING(32), allowNull: true },
    reference_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    payment_transaction_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    idempotency_key: { type: DataTypes.STRING(128), allowNull: true },
    description: { type: DataTypes.STRING(255), allowNull: true },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'wallet_transactions', timestamps: true, createdAt: 'created_at', updatedAt: false });
