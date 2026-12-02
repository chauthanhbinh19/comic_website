'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('SystemSetting', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    key_name: { type: DataTypes.STRING(128), allowNull: false },
    value: { type: DataTypes.TEXT, allowNull: true },
    group_name: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'general' },
    is_secret: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    updated_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'system_settings', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
