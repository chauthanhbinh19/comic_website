'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Banner', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    title: { type: DataTypes.STRING(191), allowNull: false },
    image_url: { type: DataTypes.STRING(500), allowNull: false },
    link_url: { type: DataTypes.STRING(500), allowNull: true },
    placement: { type: DataTypes.ENUM('home_hero', 'home_popup', 'sidebar', 'reader'), allowNull: false },
    audience: { type: DataTypes.ENUM('all', 'guest', 'free', 'member'), allowNull: false, defaultValue: 'all' },
    starts_at: { type: DataTypes.DATE, allowNull: true },
    ends_at: { type: DataTypes.DATE, allowNull: true },
    impression_limit: { type: DataTypes.BIGINT, allowNull: true },
    click_limit: { type: DataTypes.BIGINT, allowNull: true },
    impressions: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    clicks: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'banners', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
