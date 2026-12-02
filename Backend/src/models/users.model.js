'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('User', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    email: { type: DataTypes.STRING(191), allowNull: true },
    phone: { type: DataTypes.STRING(32), allowNull: true },
    username: { type: DataTypes.STRING(64), allowNull: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: true },
    display_name: { type: DataTypes.STRING(128), allowNull: true },
    avatar_url: { type: DataTypes.STRING(500), allowNull: true },
    avatar_public_id: { type: DataTypes.STRING(255), allowNull: true },
    birthdate: { type: DataTypes.DATEONLY, allowNull: true },
    role_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    status: { type: DataTypes.ENUM('pending', 'active', 'locked', 'banned'), allowNull: false, defaultValue: 'pending' },
    locked_reason: { type: DataTypes.STRING(255), allowNull: true },
    locked_until: { type: DataTypes.DATE, allowNull: true },
    email_verified_at: { type: DataTypes.DATE, allowNull: true },
    phone_verified_at: { type: DataTypes.DATE, allowNull: true },
    google_id: { type: DataTypes.STRING(64), allowNull: true },
    token_version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    last_login_at: { type: DataTypes.DATE, allowNull: true },
    last_login_ip: { type: DataTypes.STRING(64), allowNull: true },
    admin_note: { type: DataTypes.TEXT, allowNull: true },
    privacy_settings: { type: DataTypes.TEXT, allowNull: true },
  }, { tableName: 'users', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
