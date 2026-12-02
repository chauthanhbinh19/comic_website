'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ChapterContentVersion', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    version: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: true },
    body: { type: DataTypes.TEXT("long"), allowNull: true },
    note: { type: DataTypes.STRING(255), allowNull: true },
    edited_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, { tableName: 'chapter_content_versions', timestamps: true, createdAt: 'created_at', updatedAt: false });
