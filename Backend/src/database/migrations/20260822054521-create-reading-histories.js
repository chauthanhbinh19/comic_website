'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('reading_histories', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      storyId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'stories',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      lastReadChapterId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'chapters',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    // Thêm Unique Index tránh ghi đè lặp lại câu truyện cho cùng 1 user
    await queryInterface.addIndex('reading_histories', ['userId', 'storyId'], {
      unique: true,
      name: 'unique_user_story_history',
    });

    // Index hỗ trợ sắp xếp danh sách đọc gần nhất
    await queryInterface.addIndex('reading_histories', ['userId', 'updatedAt'], {
      name: 'idx_user_history_updated',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('reading_histories');
  },
};