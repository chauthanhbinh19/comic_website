'use strict';
// Used by BOTH sequelize-cli (see .sequelizerc) and the application.
require('dotenv').config();

const base = {
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'reading_platform',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  dialect: 'mysql',
  timezone: '+00:00',
  logging: false,
  define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
  dialectOptions: { charset: 'utf8mb4', decimalNumbers: true },
  pool: {
    max: Number(process.env.DB_POOL_MAX || 20),
    min: Number(process.env.DB_POOL_MIN || 2),
    acquire: 30000,
    idle: 10000,
  },
};

module.exports = {
  development: { ...base },
  test: { ...base, database: process.env.DB_TEST_NAME || `${base.database}_test` },
  production: { ...base },
};
