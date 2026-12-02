'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('coupons', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      code: { type: Sequelize.STRING(64), unique: true, allowNull: false },
      name: { type: Sequelize.STRING(191), allowNull: true },
      type: { type: Sequelize.ENUM('percent', 'fixed'), allowNull: false },
      value: { type: Sequelize.BIGINT, allowNull: false },
      max_discount: { type: Sequelize.BIGINT, allowNull: true },
      min_amount: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      applies_to: { type: Sequelize.ENUM('all', 'membership', 'topup', 'chapter'), allowNull: false, defaultValue: 'all' },
      usage_limit: { type: Sequelize.INTEGER, allowNull: true },
      per_user_limit: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      used_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      starts_at: { type: Sequelize.DATE, allowNull: true },
      ends_at: { type: Sequelize.DATE, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('coupons', ['is_active', 'starts_at', 'ends_at'], { name: 'ix_coupons_is_active_starts_at_ends_at' });
    await queryInterface.addIndex('coupons', ['deleted_at'], { name: 'ix_coupons_deleted_at' });

    await queryInterface.createTable('coupon_redemptions', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      coupon_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'coupons', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      payment_transaction_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'payment_transactions', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      discount_amount: { type: Sequelize.BIGINT, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('coupon_redemptions', ['coupon_id', 'user_id'], { name: 'ix_coupon_redemptions_coupon_id_user_id' });

    await queryInterface.createTable('promotions', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: Sequelize.STRING(191), allowNull: false },
      type: { type: Sequelize.ENUM('flash_sale', 'event', 'topup_bonus'), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      discount_percent: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      bonus_percent: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      starts_at: { type: Sequelize.DATE, allowNull: false },
      ends_at: { type: Sequelize.DATE, allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('promotions', ['is_active', 'starts_at', 'ends_at'], { name: 'ix_promotions_is_active_starts_at_ends_at' });
    await queryInterface.addIndex('promotions', ['deleted_at'], { name: 'ix_promotions_deleted_at' });

    await queryInterface.createTable('banners', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      title: { type: Sequelize.STRING(191), allowNull: false },
      image_url: { type: Sequelize.STRING(500), allowNull: false },
      link_url: { type: Sequelize.STRING(500), allowNull: true },
      placement: { type: Sequelize.ENUM('home_hero', 'home_popup', 'sidebar', 'reader'), allowNull: false },
      audience: { type: Sequelize.ENUM('all', 'guest', 'free', 'member'), allowNull: false, defaultValue: 'all' },
      starts_at: { type: Sequelize.DATE, allowNull: true },
      ends_at: { type: Sequelize.DATE, allowNull: true },
      impression_limit: { type: Sequelize.BIGINT, allowNull: true },
      click_limit: { type: Sequelize.BIGINT, allowNull: true },
      impressions: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      clicks: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('banners', ['placement', 'is_active', 'sort_order'], { name: 'ix_banners_placement_is_active_sort_order' });
    await queryInterface.addIndex('banners', ['deleted_at'], { name: 'ix_banners_deleted_at' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('banners');
    await queryInterface.dropTable('promotions');
    await queryInterface.dropTable('coupon_redemptions');
    await queryInterface.dropTable('coupons');
  },
};
