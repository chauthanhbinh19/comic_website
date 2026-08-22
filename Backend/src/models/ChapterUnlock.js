const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ChapterUnlock = sequelize.define('ChapterUnlock', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  chapterId: { type: DataTypes.UUID, allowNull: false },
  priceCoin: { type: DataTypes.INTEGER, allowNull: false },
  unlockedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  timestamps: true,
  tableName: 'chapter_unlocks',
  indexes: [{ unique: true, fields: ['userId', 'chapterId'] }],
});

module.exports = ChapterUnlock;