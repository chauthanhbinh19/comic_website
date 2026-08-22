const { sequelize } = require('./models'); // trỏ đúng đường dẫn file index chứa sequelize

async function syncDb() {
  // force: true sẽ DROP toàn bộ bảng cũ và CREATE lại chuẩn theo Model
  await sequelize.sync({ force: true }); 
  console.log('Đã đồng bộ lại toàn bộ Database thành công!');
  process.exit();
}

syncDb();