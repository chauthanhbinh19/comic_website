const { User, Story, Chapter, Comment, Transaction, sequelize } = require('../models');
const { userRepository, storyRepository, commentRepository, transactionRepository } = require('../repositories');
const { Op } = require('sequelize');

class AdminService {
  async getDashboardStats() {
    const [users, stories, chapters, comments, successfulTransactions, revenue] = await Promise.all([
      User.count(), Story.count(), Chapter.count(), Comment.count(),
      Transaction.count({ where: { status: 'SUCCESS' } }),
      Transaction.sum('amount', { where: { status: 'SUCCESS' } }),
    ]);
    return {
      users, activeUsers: await userRepository.countByStatus('ACTIVE'),
      stories, chapters, comments, successfulTransactions,
      revenue: Number(revenue || 0),
    };
  }

  async getUsers(query) { return userRepository.findAllForAdmin(query); }
  async updateUser(id, data) {
    const user = await userRepository.update(id, data);
    if (!user) throw new Error('Không tìm thấy người dùng!');
    return user;
  }
  async getStories(query) { return storyRepository.findAll(query); }
  async getComments(query) { return commentRepository.findAllForAdmin(query); }
  async deleteComment(id) { return commentRepository.deleteById(id); }
  async getTransactions(query) { return transactionRepository.findAllForAdmin(query); }

  // Lấy dữ liệu doanh thu vẽ biểu đồ
  async getRevenueChartData(type = 'monthly') {
    let dateFormat;
    let limit;

    // Định dạng nhóm dữ liệu theo PostgreSQL
    if (type === 'daily') {
      dateFormat = 'YYYY-MM-DD';
      limit = 30; // 30 ngày gần nhất
    } else {
      dateFormat = 'YYYY-MM';
      limit = 12; // 12 tháng gần nhất
    }

    const chartData = await Transaction.findAll({
      attributes: [
        [sequelize.fn('TO_CHAR', sequelize.col('createdAt'), dateFormat), 'timePeriod'],
        [sequelize.fn('SUM', sequelize.col('amount')), 'totalRevenue'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalTransactions'],
      ],
      where: { status: 'SUCCESS' },
      group: [sequelize.fn('TO_CHAR', sequelize.col('createdAt'), dateFormat)],
      order: [[sequelize.fn('TO_CHAR', sequelize.col('createdAt'), dateFormat), 'ASC']],
      limit,
      raw: true,
    });

    return chartData;
  }

  // Top 5 truyện có lượt xem / doanh thu cao nhất
  async getTopStories() {
    return await Story.findAll({
      limit: 5,
      order: [['viewCount', 'DESC']],
      attributes: ['id', 'title', 'slug', 'coverImage', 'viewCount'],
    });
  }
}

module.exports = new AdminService();