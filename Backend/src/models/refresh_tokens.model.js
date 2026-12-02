'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('RefreshToken', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    token_hash: { type: DataTypes.STRING(64), allowNull: false },
    family_id: { type: DataTypes.STRING(36), allowNull: false },
    device_id: { type: DataTypes.STRING(64), allowNull: true },
    device_name: { type: DataTypes.STRING(128), allowNull: true },
    user_agent: { type: DataTypes.STRING(255), allowNull: true },
    ip: { type: DataTypes.STRING(64), allowNull: true },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    last_used_at: { type: DataTypes.DATE, allowNull: true },
    revoked_at: { type: DataTypes.DATE, allowNull: true },
    replaced_by_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'refresh_tokens', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
