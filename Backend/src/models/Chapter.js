const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Chapter = sequelize.define('Chapter', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  chapterNumber: {
    type: DataTypes.FLOAT, // Cho phép chương 1.5, 2.5
    allowNull: false,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  slug: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT('long'), // Nội dung chữ hoặc danh sách link ảnh (nếu truyện tranh)
    allowNull: false,
  },
  isVipOnly: {
    type: DataTypes.BOOLEAN, // Chỉ hội viên VIP được đọc
    defaultValue: false,
  },
  priceCoin: {
    type: DataTypes.INTEGER, // Giá mở khóa bằng Xu nếu không phải VIP
    defaultValue: 0,
  },
  viewCount: {
    type: DataTypes.BIGINT,
    defaultValue: 0,
  },
}, {
  timestamps: true,
  tableName: 'chapters',
});

module.exports = Chapter;