'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('AuthToken', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    type: { type: DataTypes.ENUM('email_verify', 'password_reset', 'phone_verify'), allowNull: false },
    token_hash: { type: DataTypes.STRING(64), allowNull: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    used_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'auth_tokens', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
