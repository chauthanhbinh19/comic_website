'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ReadingHistory', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    duration_seconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    device_id: { type: DataTypes.STRING(64), allowNull: true },
  }, { tableName: 'reading_history', timestamps: true, createdAt: 'created_at', updatedAt: false });
