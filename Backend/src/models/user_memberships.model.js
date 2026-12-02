'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('UserMembership', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    plan_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    status: { type: DataTypes.ENUM('pending', 'active', 'expired', 'cancelled', 'paused'), allowNull: false, defaultValue: 'pending' },
    source: { type: DataTypes.ENUM('purchase', 'gift', 'trial', 'admin', 'coupon'), allowNull: false, defaultValue: 'purchase' },
    started_at: { type: DataTypes.DATE, allowNull: true },
    expires_at: { type: DataTypes.DATE, allowNull: true },
    auto_renew: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    cancelled_at: { type: DataTypes.DATE, allowNull: true },
    paused_at: { type: DataTypes.DATE, allowNull: true },
    free_unlocks_remaining: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    payment_transaction_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'user_memberships', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
