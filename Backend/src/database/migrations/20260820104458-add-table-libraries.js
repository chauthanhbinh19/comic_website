'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('libraries', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      story_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'stories',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      status: {
        type: Sequelize.ENUM('reading', 'plan_to_read', 'completed'),
        defaultValue: 'reading',
        allowNull: false,
      },
      last_read_chapter_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    // Ràng buộc 1 user không thể thêm trùng 1 story nhiều lần
    await queryInterface.addConstraint('libraries', {
      fields: ['user_id', 'story_id'],
      type: 'unique',
      name: 'unique_user_story_library',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('libraries');
  },
};