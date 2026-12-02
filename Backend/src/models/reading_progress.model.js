'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ReadingProgress', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    chapter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    percent: { type: DataTypes.DECIMAL(5,2), allowNull: false, defaultValue: 0 },
    page_number: { type: DataTypes.INTEGER, allowNull: true },
    scroll_position: { type: DataTypes.INTEGER, allowNull: true },
    device_id: { type: DataTypes.STRING(64), allowNull: true },
    completed_at: { type: DataTypes.DATE, allowNull: true },
    last_read_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'reading_progress', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
