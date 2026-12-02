'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Notification', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    campaign_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    type: { type: DataTypes.ENUM('chapter', 'reply', 'membership', 'payment', 'promotion', 'event', 'system'), allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: true },
    link_url: { type: DataTypes.STRING(500), allowNull: true },
    read_at: { type: DataTypes.DATE, allowNull: true },
    email_status: { type: DataTypes.ENUM('none', 'pending', 'sent', 'failed'), allowNull: false, defaultValue: 'none' },
    push_status: { type: DataTypes.ENUM('none', 'pending', 'sent', 'failed'), allowNull: false, defaultValue: 'none' },
  }, { tableName: 'notifications', timestamps: true, createdAt: 'created_at', updatedAt: false });
