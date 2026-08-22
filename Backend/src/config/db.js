const { Sequelize } = require('sequelize');
const env = require('./env');

const sequelize = new Sequelize(
  env.db.name,
  env.db.user,
  env.db.password,
  {
    host: env.db.host,
    port: env.db.port,
    dialect: 'postgres',
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 60000,
      idle: 10000,
    },
    timezone: '+07:00',
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log(`✅ Kết nối PostgreSQL Database (${env.db.host}:${env.db.port}) thành công!`);
  } catch (error) {
    console.error('❌ Kết nối Database thất bại:', error.message);
    process.exit(1);
  }
};

module.exports = {
  sequelize,
  connectDB,
};

// const sequelize = new Sequelize('comic_database', 'postgres', 'binh123456', {
//   host: '127.0.0.1',
//   port: 5433,
//   dialect: 'postgres',
//   logging: console.log,
//   dialectOptions: {
//     connectTimeout: 60000
//   }
// });

// const connectDB = async () => {
//   try {
//     await sequelize.authenticate();
//     console.log('✅ Kết nối PostgreSQL Database thành công!');
//   } catch (error) {
//     console.error('❌ Kết nối Database thất bại:', error.message);
//     process.exit(1);
//   }
// };

// module.exports = { sequelize, connectDB };