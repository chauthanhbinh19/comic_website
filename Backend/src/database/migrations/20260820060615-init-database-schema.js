'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Kích hoạt Extension UUID
    await queryInterface.sequelize.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');

    // 2. Users
    await queryInterface.createTable('users', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      username: { type: Sequelize.STRING, allowNull: false, unique: true },
      email: { type: Sequelize.STRING, allowNull: false, unique: true },
      password: { type: Sequelize.STRING, allowNull: false },
      role: { type: Sequelize.ENUM('ADMIN', 'AUTHOR', 'MODERATOR', 'USER'), defaultValue: 'USER' },
      status: { type: Sequelize.ENUM('ACTIVE', 'SUSPENDED'), defaultValue: 'ACTIVE' },
      coinBalance: { type: Sequelize.INTEGER, defaultValue: 0 },
      isVip: { type: Sequelize.BOOLEAN, defaultValue: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 3. Categories
    await queryInterface.createTable('categories', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      name: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      slug: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 4. Stories
    await queryInterface.createTable('stories', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      title: { type: Sequelize.STRING(255), allowNull: false },
      slug: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      coverImage: { type: Sequelize.STRING },
      description: { type: Sequelize.TEXT },
      authorName: { type: Sequelize.STRING(100), allowNull: false },
      status: { type: Sequelize.ENUM('ONGOING', 'COMPLETED', 'PAUSED'), defaultValue: 'ONGOING' },
      viewCount: { type: Sequelize.BIGINT, defaultValue: 0 },
      ratingAvg: { type: Sequelize.FLOAT, defaultValue: 0 },
      ratingCount: { type: Sequelize.INTEGER, defaultValue: 0 },
      uploaderId: {
        type: Sequelize.UUID,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 5. story_categories
    await queryInterface.createTable('story_categories', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      storyId: {
        type: Sequelize.UUID,
        references: { model: 'stories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      categoryId: {
        type: Sequelize.UUID,
        references: { model: 'categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 6. Chapters
    await queryInterface.createTable('chapters', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      chapterNumber: { type: Sequelize.FLOAT, allowNull: false },
      title: { type: Sequelize.STRING(255), allowNull: false },
      slug: { type: Sequelize.STRING(255), allowNull: false },
      content: { type: Sequelize.TEXT, allowNull: false },
      isVipOnly: { type: Sequelize.BOOLEAN, defaultValue: false },
      priceCoin: { type: Sequelize.INTEGER, defaultValue: 0 },
      viewCount: { type: Sequelize.BIGINT, defaultValue: 0 },
      storyId: {
        type: Sequelize.UUID,
        references: { model: 'stories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      chapterId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'chapters', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 6b. Chapter unlocks: lưu các chương người dùng đã mở bằng Coin
    await queryInterface.createTable('chapter_unlocks', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      chapterId: { type: Sequelize.UUID, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      priceCoin: { type: Sequelize.INTEGER, allowNull: false },
      unlockedAt: { type: Sequelize.DATE, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addConstraint('chapter_unlocks', { fields: ['userId', 'chapterId'], type: 'unique', name: 'chapter_unlocks_user_chapter_unique' });

    // 7. Comments
    await queryInterface.createTable('comments', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      content: { type: Sequelize.TEXT, allowNull: false },
      userId: {
        type: Sequelize.UUID,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      storyId: {
        type: Sequelize.UUID,
        references: { model: 'stories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 8. Bookmarks (BỔ SUNG BẢNG NÀY)
    await queryInterface.createTable('bookmarks', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      userId: {
        type: Sequelize.UUID,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      storyId: {
        type: Sequelize.UUID,
        references: { model: 'stories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 9. Ratings (BỔ SUNG BẢNG NÀY)
    await queryInterface.createTable('ratings', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      star: { type: Sequelize.INTEGER, allowNull: false },
      comment: { type: Sequelize.TEXT },
      userId: {
        type: Sequelize.UUID,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      storyId: {
        type: Sequelize.UUID,
        references: { model: 'stories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 10. vip_packages
    await queryInterface.createTable('vip_packages', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      title: { type: Sequelize.STRING(100), allowNull: false },
      durationDays: { type: Sequelize.INTEGER, allowNull: false },
      price: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      originalPrice: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      benefits: { type: Sequelize.TEXT, allowNull: true },
      isActive: { type: Sequelize.BOOLEAN, defaultValue: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 11. coin_packages
    await queryInterface.createTable('coin_packages', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      title: { type: Sequelize.STRING(100), allowNull: false },
      price: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      coinAmount: { type: Sequelize.INTEGER, allowNull: false },
      bonusCoin: { type: Sequelize.INTEGER, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 12. Tạo bảng user_subscriptions (Tham chiếu vip_packages)
    await queryInterface.createTable('user_subscriptions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      userId: {
        type: Sequelize.UUID,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      vipPackageId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'vip_packages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      startDate: { type: Sequelize.DATE, allowNull: false },
      endDate: { type: Sequelize.DATE, allowNull: false },
      status: { type: Sequelize.ENUM('ACTIVE', 'EXPIRED', 'CANCELLED'), defaultValue: 'ACTIVE' },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // 13. Tạo bảng transactions (Tham chiếu vip_packages)
    await queryInterface.createTable('transactions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('uuid_generate_v4()'), primaryKey: true },
      userId: {
        type: Sequelize.UUID,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      vipPackageId: {
        type: Sequelize.UUID,
        allowNull: true, // Cho phép NULL nếu giao dịch là nạp Coin
        references: { model: 'vip_packages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      coinPackageId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'coin_packages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      transactionCode: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      paymentMethod: { type: Sequelize.ENUM('VNPAY', 'MOMO', 'ZALOPAY', 'BANK_TRANSFER'), allowNull: false },
      type: { type: Sequelize.ENUM('VIP_SUBSCRIPTION', 'COIN_RECHARGE'), allowNull: false },
      status: { type: Sequelize.ENUM('PENDING', 'SUCCESS', 'FAILED'), defaultValue: 'PENDING' },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('coin_packages');
    await queryInterface.dropTable('vip_packages');
    await queryInterface.dropTable('transactions');
    await queryInterface.dropTable('user_subscriptions');
    await queryInterface.dropTable('ratings');
    await queryInterface.dropTable('bookmarks');
    await queryInterface.dropTable('comments');
    await queryInterface.dropTable('chapter_unlocks');
    await queryInterface.dropTable('chapters');
    await queryInterface.dropTable('story_categories');
    await queryInterface.dropTable('stories');
    await queryInterface.dropTable('categories');
    await queryInterface.dropTable('users');
  }
};