'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Rating', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    score: { type: DataTypes.TINYINT, allowNull: false },
    review: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.ENUM('visible', 'pending', 'hidden'), allowNull: false, defaultValue: 'visible' },
  }, { tableName: 'ratings', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', paranoid: true, deletedAt: 'deleted_at' });
