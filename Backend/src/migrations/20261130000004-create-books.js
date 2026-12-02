'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('books', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      title: { type: Sequelize.STRING(255), allowNull: false },
      original_title: { type: Sequelize.STRING(255), allowNull: true },
      slug: { type: Sequelize.STRING(191), unique: true, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      content_type: { type: Sequelize.ENUM('novel', 'light_novel', 'web_novel', 'manga', 'manhwa', 'manhua', 'comic', 'other'), allowNull: false, defaultValue: 'novel' },
      chapter_format: { type: Sequelize.ENUM('text', 'image', 'mixed'), allowNull: false, defaultValue: 'text' },
      cover_url: { type: Sequelize.STRING(500), allowNull: true },
      background_url: { type: Sequelize.STRING(500), allowNull: true },
      banner_url: { type: Sequelize.STRING(500), allowNull: true },
      language: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'vi' },
      country: { type: Sequelize.STRING(64), allowNull: true },
      source: { type: Sequelize.STRING(255), allowNull: true },
      publisher: { type: Sequelize.STRING(191), allowNull: true },
      age_rating: { type: Sequelize.ENUM('all', '13', '16', '18'), allowNull: false, defaultValue: 'all' },
      audience: { type: Sequelize.ENUM('all', 'male', 'female', 'teen'), allowNull: false, defaultValue: 'all' },
      status: { type: Sequelize.ENUM('ongoing', 'completed', 'hiatus', 'dropped'), allowNull: false, defaultValue: 'ongoing' },
      publish_status: { type: Sequelize.ENUM('draft', 'scheduled', 'published', 'unpublished'), allowNull: false, defaultValue: 'draft' },
      is_hidden: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_featured: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_recommended: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_exclusive: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      access_type: { type: Sequelize.ENUM('free', 'paid', 'membership'), allowNull: false, defaultValue: 'free' },
      copyright_info: { type: Sequelize.TEXT, allowNull: true },
      released_at: { type: Sequelize.DATE, allowNull: true },
      last_chapter_at: { type: Sequelize.DATE, allowNull: true },
      chapter_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      view_count: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      rating_avg: { type: Sequelize.DECIMAL(3,2), allowNull: false, defaultValue: 0 },
      rating_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      favorite_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      follow_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('books', ['publish_status', 'is_hidden', 'last_chapter_at'], { name: 'ix_books_publish_status_is_hidden_last_chapter_at' });
    await queryInterface.addIndex('books', ['content_type', 'publish_status'], { name: 'ix_books_content_type_publish_status' });
    await queryInterface.addIndex('books', ['is_featured', 'publish_status'], { name: 'ix_books_is_featured_publish_status' });
    await queryInterface.addIndex('books', ['view_count'], { name: 'ix_books_view_count' });
    await queryInterface.addIndex('books', ['rating_avg'], { name: 'ix_books_rating_avg' });
    await queryInterface.addIndex('books', ['title'], { name: 'ix_books_title' });
    await queryInterface.addIndex('books', ['deleted_at'], { name: 'ix_books_deleted_at' });

    await queryInterface.createTable('book_alt_titles', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      title: { type: Sequelize.STRING(255), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('book_alt_titles', ['book_id'], { name: 'ix_book_alt_titles_book_id' });
    await queryInterface.addIndex('book_alt_titles', ['title'], { name: 'ix_book_alt_titles_title' });

    await queryInterface.createTable('book_authors', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      author_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'authors', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      role: { type: Sequelize.ENUM('author', 'translator', 'artist', 'publisher'), allowNull: false, defaultValue: 'author' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('book_authors', ['book_id', 'author_id', 'role'], { unique: true, name: 'ux_book_authors_book_id_author_id_role' });
    await queryInterface.addIndex('book_authors', ['author_id'], { name: 'ix_book_authors_author_id' });

    await queryInterface.createTable('book_categories', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      category_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'categories', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('book_categories', ['book_id', 'category_id'], { unique: true, name: 'ux_book_categories_book_id_category_id' });
    await queryInterface.addIndex('book_categories', ['category_id'], { name: 'ix_book_categories_category_id' });

    await queryInterface.createTable('book_tags', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      tag_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'tags', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('book_tags', ['book_id', 'tag_id'], { unique: true, name: 'ux_book_tags_book_id_tag_id' });
    await queryInterface.addIndex('book_tags', ['tag_id'], { name: 'ix_book_tags_tag_id' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('book_tags');
    await queryInterface.dropTable('book_categories');
    await queryInterface.dropTable('book_authors');
    await queryInterface.dropTable('book_alt_titles');
    await queryInterface.dropTable('books');
  },
};
