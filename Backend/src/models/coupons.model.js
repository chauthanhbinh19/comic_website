'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Coupon', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    code: { type: DataTypes.STRING(64), allowNull: false },
    name: { type: DataTypes.STRING(191), allowNull: true },
    type: { type: DataTypes.ENUM('percent', 'fixed'), allowNull: false },
    value: { type: DataTypes.BIGINT, allowNull: false },
    max_discount: { type: DataTypes.BIGINT, allowNull: true },
    min_amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    applies_to: { type: DataTypes.ENUM('all', 'membership', 'topup', 'chapter'), allowNull: false, defaultValue: 'all' },
    usage_limit: { type: DataTypes.INTEGER, allowNull: true },
    per_user_limit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    used_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    starts_at: { type: DataTypes.DATE, allowNull: true },
    ends_at: { type: DataTypes.DATE, allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'coupons', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
