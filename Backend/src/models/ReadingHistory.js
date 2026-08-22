const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ReadingHistory = sequelize.define('ReadingHistory', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  storyId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  lastReadChapterId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
}, {
  timestamps: true,
  tableName: 'reading_histories',
  indexes: [
    {
      unique: true,
      fields: ['userId', 'storyId'], // Mỗi user chỉ có 1 bản ghi lịch sử cho 1 truyện
    },
    {
      fields: ['userId', 'updatedAt'], // Tối ưu query sắp xếp lịch sử gần đây
    }
  ],
});

module.exports = ReadingHistory;