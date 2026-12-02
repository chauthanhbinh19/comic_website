'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Chapter', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    number: { type: DataTypes.DECIMAL(8,2), allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: true },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    access_type: { type: DataTypes.ENUM('free', 'paid', 'membership'), allowNull: false, defaultValue: 'free' },
    required_tier: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    price: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.ENUM('draft', 'scheduled', 'published', 'hidden'), allowNull: false, defaultValue: 'draft' },
    publish_at: { type: DataTypes.DATE, allowNull: true },
    published_at: { type: DataTypes.DATE, allowNull: true },
    word_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    page_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    total_size_bytes: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    view_count: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    is_reported: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    updated_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'chapters', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
