'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('CouponRedemption', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    coupon_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    payment_transaction_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    discount_amount: { type: DataTypes.BIGINT, allowNull: false },
  }, { tableName: 'coupon_redemptions', timestamps: true, createdAt: 'created_at', updatedAt: false });
