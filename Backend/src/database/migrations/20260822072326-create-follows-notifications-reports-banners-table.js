'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Follows
    await queryInterface.createTable('follows', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      targetId: { type: Sequelize.UUID, allowNull: false },
      targetType: { type: Sequelize.ENUM('story', 'author'), allowNull: false },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });
    await queryInterface.addIndex('follows', ['userId', 'targetId', 'targetType'], { unique: true });

    // 2. Notifications
    await queryInterface.createTable('notifications', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      title: { type: Sequelize.STRING(255), allowNull: false },
      message: { type: Sequelize.TEXT, allowNull: false },
      type: { type: Sequelize.ENUM('new_chapter', 'system', 'comment_reply', 'promotion'), defaultValue: 'system' },
      link: { type: Sequelize.STRING(500), allowNull: true },
      isRead: { type: Sequelize.BOOLEAN, defaultValue: false },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });

    // 3. Reports
    await queryInterface.createTable('reports', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      targetId: { type: Sequelize.UUID, allowNull: false },
      targetType: { type: Sequelize.ENUM('story', 'chapter', 'comment'), allowNull: false },
      reason: { type: Sequelize.STRING(255), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM('pending', 'resolved', 'rejected'), defaultValue: 'pending' },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });

    // 4. Banners
    await queryInterface.createTable('banners', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      title: { type: Sequelize.STRING(100), allowNull: false },
      imageUrl: { type: Sequelize.STRING(500), allowNull: false },
      linkUrl: { type: Sequelize.STRING(500), allowNull: true },
      position: { type: Sequelize.STRING(50), defaultValue: 'home_top' },
      order: { type: Sequelize.INTEGER, defaultValue: 0 },
      isActive: { type: Sequelize.BOOLEAN, defaultValue: true },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('banners');
    await queryInterface.dropTable('reports');
    await queryInterface.dropTable('notifications');
    await queryInterface.dropTable('follows');
  },
};