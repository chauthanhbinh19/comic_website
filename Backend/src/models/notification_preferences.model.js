'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('NotificationPreference', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    type: { type: DataTypes.STRING(32), allowNull: false },
    in_app: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    email: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    push: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'notification_preferences', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
