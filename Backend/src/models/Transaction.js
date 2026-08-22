const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Transaction = sequelize.define('Transaction', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  vipPackageId: {
    type: DataTypes.UUID, // Đảm bảo là UUID, không phải INTEGER
    allowNull: true,
    references: {
      model: 'vip_packages',
      key: 'id'
    }
  },
  coinPackageId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'coin_packages', key: 'id' },
  },
  transactionCode: {
    type: DataTypes.STRING(100), // Mã giao dịch hệ thống / Cổng thanh toán
    allowNull: false,
    unique: true,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  paymentMethod: {
    type: DataTypes.ENUM('VNPAY', 'MOMO', 'ZALOPAY', 'BANK_TRANSFER'),
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('VIP_SUBSCRIPTION', 'COIN_RECHARGE'), // Nạp VIP hoặc Nạp Xu
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'SUCCESS', 'FAILED'),
    defaultValue: 'PENDING',
  },
}, {
  timestamps: true,
  tableName: 'transactions',
});

module.exports = Transaction;