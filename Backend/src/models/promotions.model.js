'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Promotion', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(191), allowNull: false },
    type: { type: DataTypes.ENUM('flash_sale', 'event', 'topup_bonus'), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    discount_percent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    bonus_percent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    starts_at: { type: DataTypes.DATE, allowNull: false },
    ends_at: { type: DataTypes.DATE, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'promotions', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
