'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('CmsPage', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    slug: { type: DataTypes.STRING(191), allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    content: { type: DataTypes.TEXT("long"), allowNull: true },
    type: { type: DataTypes.ENUM('page', 'policy', 'faq', 'about'), allowNull: false, defaultValue: 'page' },
    seo_title: { type: DataTypes.STRING(255), allowNull: true },
    seo_description: { type: DataTypes.STRING(500), allowNull: true },
    is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    updated_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'cms_pages', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
