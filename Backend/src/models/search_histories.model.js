'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('SearchHistory', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    keyword: { type: DataTypes.STRING(191), allowNull: false },
  }, { tableName: 'search_histories', timestamps: true, createdAt: 'created_at', updatedAt: false });
