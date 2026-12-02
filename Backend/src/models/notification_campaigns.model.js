'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('NotificationCampaign', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    title: { type: DataTypes.STRING(255), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: true },
    type: { type: DataTypes.ENUM('chapter', 'reply', 'membership', 'payment', 'promotion', 'event', 'system'), allowNull: false, defaultValue: 'system' },
    link_url: { type: DataTypes.STRING(500), allowNull: true },
    audience: { type: DataTypes.ENUM('all', 'members', 'free', 'users'), allowNull: false, defaultValue: 'all' },
    channels: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'in_app' },
    scheduled_at: { type: DataTypes.DATE, allowNull: true },
    status: { type: DataTypes.ENUM('draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled'), allowNull: false, defaultValue: 'draft' },
    sent_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'notification_campaigns', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
