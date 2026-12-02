'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('library_items', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      shelf: { type: Sequelize.ENUM('reading', 'plan', 'completed', 'paused', 'dropped'), allowNull: false, defaultValue: 'reading' },
      is_following: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_favorite: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      last_chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'chapters', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      note: { type: Sequelize.TEXT, allowNull: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      last_read_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('library_items', ['user_id', 'book_id'], { unique: true, name: 'ux_library_items_user_id_book_id' });
    await queryInterface.addIndex('library_items', ['user_id', 'shelf'], { name: 'ix_library_items_user_id_shelf' });
    await queryInterface.addIndex('library_items', ['user_id', 'is_following'], { name: 'ix_library_items_user_id_is_following' });
    await queryInterface.addIndex('library_items', ['book_id', 'is_following'], { name: 'ix_library_items_book_id_is_following' });

    await queryInterface.createTable('reading_progress', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      percent: { type: Sequelize.DECIMAL(5,2), allowNull: false, defaultValue: 0 },
      page_number: { type: Sequelize.INTEGER, allowNull: true },
      scroll_position: { type: Sequelize.INTEGER, allowNull: true },
      device_id: { type: Sequelize.STRING(64), allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      last_read_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('reading_progress', ['user_id', 'chapter_id'], { unique: true, name: 'ux_reading_progress_user_id_chapter_id' });
    await queryInterface.addIndex('reading_progress', ['user_id', 'book_id', 'last_read_at'], { name: 'ix_reading_progress_user_id_book_id_last_read_at' });

    await queryInterface.createTable('reading_history', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      duration_seconds: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      device_id: { type: Sequelize.STRING(64), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('reading_history', ['user_id', 'created_at'], { name: 'ix_reading_history_user_id_created_at' });
    await queryInterface.addIndex('reading_history', ['book_id', 'created_at'], { name: 'ix_reading_history_book_id_created_at' });

    await queryInterface.createTable('chapter_views', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      viewer_hash: { type: Sequelize.STRING(64), allowNull: false },
      ip: { type: Sequelize.STRING(64), allowNull: true },
      counted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('chapter_views', ['chapter_id', 'viewer_hash', 'created_at'], { name: 'ix_chapter_views_chapter_id_viewer_hash_created_at' });
    await queryInterface.addIndex('chapter_views', ['book_id', 'created_at'], { name: 'ix_chapter_views_book_id_created_at' });
    await queryInterface.addIndex('chapter_views', ['created_at'], { name: 'ix_chapter_views_created_at' });

    await queryInterface.createTable('bookmarks', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      page_number: { type: Sequelize.INTEGER, allowNull: true },
      scroll_position: { type: Sequelize.INTEGER, allowNull: true },
      note: { type: Sequelize.STRING(500), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('bookmarks', ['user_id', 'book_id'], { name: 'ix_bookmarks_user_id_book_id' });

    await queryInterface.createTable('search_histories', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      keyword: { type: Sequelize.STRING(191), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('search_histories', ['user_id', 'created_at'], { name: 'ix_search_histories_user_id_created_at' });

    await queryInterface.createTable('reader_settings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, unique: true, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      novel_settings: { type: Sequelize.TEXT, allowNull: true },
      comic_settings: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('reader_settings');
    await queryInterface.dropTable('search_histories');
    await queryInterface.dropTable('bookmarks');
    await queryInterface.dropTable('chapter_views');
    await queryInterface.dropTable('reading_history');
    await queryInterface.dropTable('reading_progress');
    await queryInterface.dropTable('library_items');
  },
};
