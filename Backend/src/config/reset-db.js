// reset-db.js
const { sequelize } = require('./src/models'); // Trỏ đúng đường dẫn tới file index chứa sequelize

async function resetDatabase() {
  try {
    // force: true sẽ DROP ALL TABLES và tạo lại theo đúng định nghĩa trong Models
    await sequelize.sync({ force: true });
    console.log('✅ Đã xóa toàn bộ bảng và tạo lại thành công!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi khi reset database:', error);
    process.exit(1);
  }
}

resetDatabase();