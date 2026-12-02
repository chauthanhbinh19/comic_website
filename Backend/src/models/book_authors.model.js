'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('BookAuthor', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    author_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    role: { type: DataTypes.ENUM('author', 'translator', 'artist', 'publisher'), allowNull: false, defaultValue: 'author' },
  }, { tableName: 'book_authors', timestamps: true, createdAt: 'created_at', updatedAt: false });
