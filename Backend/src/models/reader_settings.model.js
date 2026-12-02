'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('ReaderSetting', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    novel_settings: { type: DataTypes.TEXT, allowNull: true },
    comic_settings: { type: DataTypes.TEXT, allowNull: true },
  }, { tableName: 'reader_settings', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
