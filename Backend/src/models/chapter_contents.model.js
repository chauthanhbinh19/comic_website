'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ChapterContent', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    body: { type: DataTypes.TEXT("long"), allowNull: true },
    format: { type: DataTypes.ENUM('plain', 'html', 'markdown'), allowNull: false, defaultValue: 'html' },
  }, { tableName: 'chapter_contents', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
