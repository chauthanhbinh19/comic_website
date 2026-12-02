'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ChapterImage', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    page_number: { type: DataTypes.INTEGER, allowNull: false },
    image_url: { type: DataTypes.STRING(500), allowNull: false },
    public_id: { type: DataTypes.STRING(255), allowNull: true },
    width: { type: DataTypes.INTEGER, allowNull: true },
    height: { type: DataTypes.INTEGER, allowNull: true },
    size_bytes: { type: DataTypes.INTEGER, allowNull: true },
  }, { tableName: 'chapter_images', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
