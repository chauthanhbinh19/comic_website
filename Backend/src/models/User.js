const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('ADMIN', 'AUTHOR', 'MODERATOR', 'USER'),
    defaultValue: 'USER',
  },
  status: {
    type: DataTypes.ENUM('ACTIVE', 'SUSPENDED'),
    defaultValue: 'ACTIVE',
  },
  coinBalance: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  isVip: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'users',
  timestamps: true,
});

module.exports = User;