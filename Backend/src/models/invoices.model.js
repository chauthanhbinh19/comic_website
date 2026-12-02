'use strict';
// Generated from the same schema as the migrations. Attribute names equal column names (snake_case).
module.exports = (sequelize, DataTypes) =>
  sequelize.define('Invoice', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    code: { type: DataTypes.STRING(64), allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    payment_transaction_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    amount: { type: DataTypes.BIGINT, allowNull: false },
    tax_amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.ENUM('issued', 'void'), allowNull: false, defaultValue: 'issued' },
    issued_at: { type: DataTypes.DATE, allowNull: true },
    billing_info: { type: DataTypes.TEXT, allowNull: true },
  }, { tableName: 'invoices', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });
