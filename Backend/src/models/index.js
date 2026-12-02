'use strict';
const fs = require('fs');
const path = require('path');
const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

const db = {};
for (const file of fs.readdirSync(__dirname)) {
  if (!file.endsWith('.model.js')) continue;
  const model = require(path.join(__dirname, file))(sequelize, DataTypes);
  db[model.name] = model;
}
require('./associations')(db);

db.sequelize = sequelize;
db.Sequelize = require('sequelize');
module.exports = db;
