const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const VipPackage = sequelize.define('VipPackage', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4, // 👈 Đổi từ INTEGER sang UUID
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING(100), // Ví dụ: VIP 1 Tháng, VIP 1 Năm
    allowNull: false,
  },
  durationDays: {
    type: DataTypes.INTEGER, // Số ngày hiệu lực: 30, 180, 365
    allowNull: false,
  },
  price: {
    type: DataTypes.DECIMAL(12, 2), // Giá tiền VND
    allowNull: false,
  },
  originalPrice: {
    type: DataTypes.DECIMAL(12, 2), // Giá gốc chưa giảm
  },
  benefits: {
    type: DataTypes.TEXT, // Mô tả quyền lợi dạng JSON hoặc chuỗi text
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  timestamps: true,
  tableName: 'vip_packages',
});

module.exports = VipPackage;