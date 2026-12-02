'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Refund', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    payment_transaction_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    amount: { type: DataTypes.BIGINT, allowNull: false },
    reason: { type: DataTypes.STRING(255), allowNull: true },
    status: { type: DataTypes.ENUM('requested', 'approved', 'rejected', 'completed', 'failed'), allowNull: false, defaultValue: 'requested' },
    requested_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    processed_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    provider_refund_id: { type: DataTypes.STRING(128), allowNull: true },
    processed_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'refunds', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
