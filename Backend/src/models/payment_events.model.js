'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('PaymentEvent', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    payment_transaction_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    provider: { type: DataTypes.STRING(32), allowNull: false },
    event_id: { type: DataTypes.STRING(128), allowNull: false },
    signature_valid: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    payload: { type: DataTypes.TEXT, allowNull: true },
    processed_at: { type: DataTypes.DATE, allowNull: true },
    error: { type: DataTypes.STRING(255), allowNull: true },
  }, { tableName: 'payment_events', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
