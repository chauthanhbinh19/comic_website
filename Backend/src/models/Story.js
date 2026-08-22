const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Story = sequelize.define('Story', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  slug: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
  },
  coverImage: {
    type: DataTypes.STRING,
  },
  description: {
    type: DataTypes.TEXT,
  },
  authorName: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('ONGOING', 'COMPLETED', 'PAUSED'),
    defaultValue: 'ONGOING',
  },
  viewCount: {
    type: DataTypes.BIGINT,
    defaultValue: 0,
  },
  ratingAvg: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  ratingCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
}, {
  timestamps: true,
  tableName: 'stories',
});

module.exports = Story;