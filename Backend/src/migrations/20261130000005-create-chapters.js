'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('chapters', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      number: { type: Sequelize.DECIMAL(8,2), allowNull: false },
      title: { type: Sequelize.STRING(255), allowNull: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      access_type: { type: Sequelize.ENUM('free', 'paid', 'membership'), allowNull: false, defaultValue: 'free' },
      required_tier: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      price: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM('draft', 'scheduled', 'published', 'hidden'), allowNull: false, defaultValue: 'draft' },
      publish_at: { type: Sequelize.DATE, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      word_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      page_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      total_size_bytes: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      view_count: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_reported: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('chapters', ['book_id', 'number'], { unique: true, name: 'ux_chapters_book_id_number' });
    await queryInterface.addIndex('chapters', ['book_id', 'status', 'sort_order'], { name: 'ix_chapters_book_id_status_sort_order' });
    await queryInterface.addIndex('chapters', ['status', 'publish_at'], { name: 'ix_chapters_status_publish_at' });
    await queryInterface.addIndex('chapters', ['published_at'], { name: 'ix_chapters_published_at' });
    await queryInterface.addIndex('chapters', ['deleted_at'], { name: 'ix_chapters_deleted_at' });

    await queryInterface.createTable('chapter_contents', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, unique: true, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      body: { type: Sequelize.TEXT("long"), allowNull: true },
      format: { type: Sequelize.ENUM('plain', 'html', 'markdown'), allowNull: false, defaultValue: 'html' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });

    await queryInterface.createTable('chapter_content_versions', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      version: { type: Sequelize.INTEGER, allowNull: false },
      title: { type: Sequelize.STRING(255), allowNull: true },
      body: { type: Sequelize.TEXT("long"), allowNull: true },
      note: { type: Sequelize.STRING(255), allowNull: true },
      edited_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('chapter_content_versions', ['chapter_id', 'version'], { unique: true, name: 'ux_chapter_content_versions_chapter_id_version' });

    await queryInterface.createTable('chapter_images', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      page_number: { type: Sequelize.INTEGER, allowNull: false },
      image_url: { type: Sequelize.STRING(500), allowNull: false },
      public_id: { type: Sequelize.STRING(255), allowNull: true },
      width: { type: Sequelize.INTEGER, allowNull: true },
      height: { type: Sequelize.INTEGER, allowNull: true },
      size_bytes: { type: Sequelize.INTEGER, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('chapter_images', ['chapter_id', 'page_number'], { unique: true, name: 'ux_chapter_images_chapter_id_page_number' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('chapter_images');
    await queryInterface.dropTable('chapter_content_versions');
    await queryInterface.dropTable('chapter_contents');
    await queryInterface.dropTable('chapters');
  },
};
