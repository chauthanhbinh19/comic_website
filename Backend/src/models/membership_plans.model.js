'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('MembershipPlan', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(128), allowNull: false },
    slug: { type: DataTypes.STRING(160), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    price: { type: DataTypes.BIGINT, allowNull: false },
    currency: { type: DataTypes.STRING(8), allowNull: false, defaultValue: 'VND' },
    duration_days: { type: DataTypes.INTEGER, allowNull: false },
    billing_cycle: { type: DataTypes.ENUM('monthly', 'quarterly', 'yearly', 'lifetime', 'custom'), allowNull: false, defaultValue: 'monthly' },
    tier_level: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    device_limit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    free_unlocks_per_cycle: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    unlock_discount_percent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    can_read_exclusive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    can_read_paid: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    priority_reading: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    trial_days: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  }, { tableName: 'membership_plans', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
