'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Tag', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(128), allowNull: false },
    slug: { type: DataTypes.STRING(160), allowNull: false },
    usage_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  }, { tableName: 'tags', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
