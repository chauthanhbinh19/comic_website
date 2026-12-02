'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ratings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      score: { type: Sequelize.TINYINT, allowNull: false },
      review: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM('visible', 'pending', 'hidden'), allowNull: false, defaultValue: 'visible' },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('ratings', ['user_id', 'book_id'], { unique: true, name: 'ux_ratings_user_id_book_id' });
    await queryInterface.addIndex('ratings', ['book_id', 'status'], { name: 'ix_ratings_book_id_status' });
    await queryInterface.addIndex('ratings', ['deleted_at'], { name: 'ix_ratings_deleted_at' });

    await queryInterface.createTable('comments', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      parent_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'comments', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      content: { type: Sequelize.TEXT, allowNull: false },
      status: { type: Sequelize.ENUM('visible', 'pending', 'hidden', 'deleted'), allowNull: false, defaultValue: 'visible' },
      like_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      reply_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      edited_at: { type: Sequelize.DATE, allowNull: true },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('comments', ['book_id', 'status', 'created_at'], { name: 'ix_comments_book_id_status_created_at' });
    await queryInterface.addIndex('comments', ['chapter_id', 'status', 'created_at'], { name: 'ix_comments_chapter_id_status_created_at' });
    await queryInterface.addIndex('comments', ['parent_id'], { name: 'ix_comments_parent_id' });
    await queryInterface.addIndex('comments', ['user_id'], { name: 'ix_comments_user_id' });
    await queryInterface.addIndex('comments', ['deleted_at'], { name: 'ix_comments_deleted_at' });

    await queryInterface.createTable('comment_likes', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      comment_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'comments', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('comment_likes', ['comment_id', 'user_id'], { unique: true, name: 'ux_comment_likes_comment_id_user_id' });

    await queryInterface.createTable('banned_keywords', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      keyword: { type: Sequelize.STRING(191), unique: true, allowNull: false },
      action: { type: Sequelize.ENUM('block', 'flag', 'mask'), allowNull: false, defaultValue: 'flag' },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });

    await queryInterface.createTable('reports', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      reporter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      target_type: { type: Sequelize.ENUM('book', 'chapter', 'comment', 'user', 'copyright'), allowNull: false },
      target_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      reason: { type: Sequelize.STRING(64), allowNull: false },
      detail: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM('open', 'reviewing', 'resolved', 'rejected'), allowNull: false, defaultValue: 'open' },
      handled_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      resolution: { type: Sequelize.TEXT, allowNull: true },
      handled_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('reports', ['target_type', 'target_id'], { name: 'ix_reports_target_type_target_id' });
    await queryInterface.addIndex('reports', ['status', 'created_at'], { name: 'ix_reports_status_created_at' });
    await queryInterface.addIndex('reports', ['reporter_id'], { name: 'ix_reports_reporter_id' });

    await queryInterface.createTable('user_violations', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      type: { type: Sequelize.ENUM('warning', 'mute', 'lock', 'ban'), allowNull: false },
      reason: { type: Sequelize.STRING(255), allowNull: false },
      report_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'reports', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('user_violations', ['user_id', 'created_at'], { name: 'ix_user_violations_user_id_created_at' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('user_violations');
    await queryInterface.dropTable('reports');
    await queryInterface.dropTable('banned_keywords');
    await queryInterface.dropTable('comment_likes');
    await queryInterface.dropTable('comments');
    await queryInterface.dropTable('ratings');
  },
};
