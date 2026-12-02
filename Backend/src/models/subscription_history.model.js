'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('SubscriptionHistory', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_membership_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    plan_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    from_plan_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    action: { type: DataTypes.ENUM('subscribe', 'renew', 'upgrade', 'downgrade', 'cancel', 'pause', 'resume', 'expire', 'refund', 'gift'), allowNull: false },
    amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    note: { type: DataTypes.STRING(255), allowNull: true },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'subscription_history', timestamps: true, createdAt: 'created_at', updatedAt: false });
