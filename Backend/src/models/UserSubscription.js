const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const UserSubscription = sequelize.define('UserSubscription', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  vipPackageId: {
    type: DataTypes.UUID, // Đảm bảo là UUID, không phải INTEGER
    allowNull: false,
    references: {
      model: 'vip_packages',
      key: 'id'
    }
  },
  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  endDate: {
    type: DataTypes.DATE, // Ngày hết hạn VIP
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('ACTIVE', 'EXPIRED', 'CANCELLED'),
    defaultValue: 'ACTIVE',
  },
}, {
  timestamps: true,
  tableName: 'user_subscriptions',
});

module.exports = UserSubscription;