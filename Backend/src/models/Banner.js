const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Banner = sequelize.define('Banner', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  title: { type: DataTypes.STRING(100), allowNull: false },
  imageUrl: { type: DataTypes.STRING(500), allowNull: false },
  linkUrl: { type: DataTypes.STRING(500), allowNull: true },
  position: { type: DataTypes.STRING(50), defaultValue: 'home_top' },
  order: { type: DataTypes.INTEGER, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  timestamps: true,
  tableName: 'banners',
});

module.exports = Banner;