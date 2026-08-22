const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Follow = sequelize.define('Follow', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  targetId: { type: DataTypes.UUID, allowNull: false }, // ID của Truyện hoặc Tác giả
  targetType: { 
    type: DataTypes.ENUM('story', 'author'), 
    allowNull: false 
  },
}, {
  timestamps: true,
  tableName: 'follows',
  indexes: [{ unique: true, fields: ['userId', 'targetId', 'targetType'] }],
});

module.exports = Follow;