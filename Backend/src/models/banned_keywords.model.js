'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('BannedKeyword', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    keyword: { type: DataTypes.STRING(191), allowNull: false },
    action: { type: DataTypes.ENUM('block', 'flag', 'mask'), allowNull: false, defaultValue: 'flag' },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'banned_keywords', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
