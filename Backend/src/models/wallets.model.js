'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Wallet', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    balance: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    promo_balance: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    pending_balance: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    points: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    currency: { type: DataTypes.STRING(8), allowNull: false, defaultValue: 'VND' },
    status: { type: DataTypes.ENUM('active', 'frozen'), allowNull: false, defaultValue: 'active' },
    version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  }, { tableName: 'wallets', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
