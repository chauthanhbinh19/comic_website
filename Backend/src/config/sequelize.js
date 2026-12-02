'use strict';
const { Sequelize } = require('sequelize');
const configs = require('./database');

const cfg = configs[process.env.NODE_ENV || 'development'] || configs.development;
const sequelize = new Sequelize(cfg.database, cfg.username, cfg.password, cfg);

module.exports = sequelize;
