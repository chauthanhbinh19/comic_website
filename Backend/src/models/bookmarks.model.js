'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Bookmark', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    page_number: { type: DataTypes.INTEGER, allowNull: true },
    scroll_position: { type: DataTypes.INTEGER, allowNull: true },
    note: { type: DataTypes.STRING(500), allowNull: true },
  }, { tableName: 'bookmarks', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
