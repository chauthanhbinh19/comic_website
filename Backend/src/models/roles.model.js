'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Role', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(64), allowNull: false },
    display_name: { type: DataTypes.STRING(128), allowNull: true },
    description: { type: DataTypes.STRING(255), allowNull: true },
    scope: { type: DataTypes.ENUM('admin', 'reader'), allowNull: false, defaultValue: 'reader' },
    level: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_system: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, { tableName: 'roles', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
