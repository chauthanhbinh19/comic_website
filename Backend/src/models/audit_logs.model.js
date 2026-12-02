'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('AuditLog', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    actor_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    actor_type: { type: DataTypes.ENUM('admin', 'user', 'system'), allowNull: false, defaultValue: 'admin' },
    action: { type: DataTypes.STRING(64), allowNull: false },
    entity_type: { type: DataTypes.STRING(64), allowNull: true },
    entity_id: { type: DataTypes.STRING(64), allowNull: true },
    before_data: { type: DataTypes.TEXT, allowNull: true },
    after_data: { type: DataTypes.TEXT, allowNull: true },
    ip: { type: DataTypes.STRING(64), allowNull: true },
    user_agent: { type: DataTypes.STRING(255), allowNull: true },
    request_id: { type: DataTypes.STRING(64), allowNull: true },
  }, { tableName: 'audit_logs', timestamps: true, createdAt: 'created_at', updatedAt: false });
