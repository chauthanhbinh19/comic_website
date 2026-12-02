'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ChapterView', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    viewer_hash: { type: DataTypes.STRING(64), allowNull: false },
    ip: { type: DataTypes.STRING(64), allowNull: true },
    counted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'chapter_views', timestamps: true, createdAt: 'created_at', updatedAt: false });
