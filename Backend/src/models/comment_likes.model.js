'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('CommentLike', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    comment_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  }, { tableName: 'comment_likes', timestamps: true, createdAt: 'created_at', updatedAt: false });
