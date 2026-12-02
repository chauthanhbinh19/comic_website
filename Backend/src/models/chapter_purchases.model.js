'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ChapterPurchase', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    price_paid: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    source: { type: DataTypes.ENUM('wallet', 'membership_unlock', 'admin', 'coupon'), allowNull: false, defaultValue: 'wallet' },
    wallet_transaction_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    status: { type: DataTypes.ENUM('active', 'refunded'), allowNull: false, defaultValue: 'active' },
  }, { tableName: 'chapter_purchases', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
