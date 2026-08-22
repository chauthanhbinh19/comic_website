const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { syncDatabase, initDB } = require('./models');
const routes = require('./routes');
const { AppError } = require('./exceptions');

const app = express();

app.set('json spaces', 2);
// 1. Middlewares xử lý request
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Route chính (Prefix /api)
app.use('/api', routes);

// 3. Middleware xử lý lỗi tập trung (Luôn đặt sau tất cả các routes)
app.use((err, req, res, next) => {
  console.error('❌ Internal Server Error:', err.stack);
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    code: err.code || 'INTERNAL_ERROR',
    message: err.message || 'Lỗi hệ thống!',
    ...(err.details ? { details: err.details } : {}),
  });
});

// 4. Khởi chạy Database và Server
const startServer = async () => {
  try {
    // Kết nối và đồng bộ DB
    if (connectDB) await connectDB();
    if (syncDatabase) await syncDatabase();
    if (initDB) await initDB();

    const PORT = env.port || 5000;
    app.listen(PORT, () => {
      console.log(`🚀 Server đang chạy tại: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Không thể khởi chạy Server:', error);
  }
};

startServer();

module.exports = app;