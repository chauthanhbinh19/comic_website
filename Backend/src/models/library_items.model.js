'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('LibraryItem', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    shelf: { type: DataTypes.ENUM('reading', 'plan', 'completed', 'paused', 'dropped'), allowNull: false, defaultValue: 'reading' },
    is_following: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_favorite: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    last_chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    note: { type: DataTypes.TEXT, allowNull: true },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    last_read_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'library_items', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
