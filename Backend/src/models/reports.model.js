'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Report', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    reporter_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    target_type: { type: DataTypes.ENUM('book', 'chapter', 'comment', 'user', 'copyright'), allowNull: false },
    target_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    reason: { type: DataTypes.STRING(64), allowNull: false },
    detail: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.ENUM('open', 'reviewing', 'resolved', 'rejected'), allowNull: false, defaultValue: 'open' },
    handled_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    resolution: { type: DataTypes.TEXT, allowNull: true },
    handled_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'reports', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
