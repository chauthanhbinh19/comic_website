const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Report = sequelize.define('Report', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  targetId: { type: DataTypes.UUID, allowNull: false }, // ID của Truyện, Chương, hoặc Comment
  targetType: { 
    type: DataTypes.ENUM('story', 'chapter', 'comment'), 
    allowNull: false 
  },
  reason: { type: DataTypes.STRING(255), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  status: { 
    type: DataTypes.ENUM('pending', 'resolved', 'rejected'), 
    defaultValue: 'pending' 
  },
}, {
  timestamps: true,
  tableName: 'reports',
});

module.exports = Report;