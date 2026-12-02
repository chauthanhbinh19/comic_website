'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Comment', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    parent_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    content: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.ENUM('visible', 'pending', 'hidden', 'deleted'), allowNull: false, defaultValue: 'visible' },
    like_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    reply_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    edited_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'comments', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
