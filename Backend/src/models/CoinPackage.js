const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const CoinPackage = sequelize.define('CoinPackage', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING(100), // Ví dụ: Túi 1000 Xu, Rương 5000 Xu
    allowNull: false,
  },
  coinAmount: {
    type: DataTypes.INTEGER, // Số Xu nhận được
    allowNull: false,
  },
  bonusCoin: {
    type: DataTypes.INTEGER, // Xu thưởng thêm
    defaultValue: 0,
  },
  price: {
    type: DataTypes.DECIMAL(12, 2), // Giá tiền
    allowNull: false,
  },
}, {
  timestamps: true,
  tableName: 'coin_packages',
});

module.exports = CoinPackage;