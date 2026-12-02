'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('UserViolation', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    type: { type: DataTypes.ENUM('warning', 'mute', 'lock', 'ban'), allowNull: false },
    reason: { type: DataTypes.STRING(255), allowNull: false },
    report_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    expires_at: { type: DataTypes.DATE, allowNull: true },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'user_violations', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
