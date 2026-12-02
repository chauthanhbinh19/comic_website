'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('membership_plans', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: Sequelize.STRING(128), allowNull: false },
      slug: { type: Sequelize.STRING(160), unique: true, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      price: { type: Sequelize.BIGINT, allowNull: false },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'VND' },
      duration_days: { type: Sequelize.INTEGER, allowNull: false },
      billing_cycle: { type: Sequelize.ENUM('monthly', 'quarterly', 'yearly', 'lifetime', 'custom'), allowNull: false, defaultValue: 'monthly' },
      tier_level: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      device_limit: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      free_unlocks_per_cycle: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      unlock_discount_percent: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      can_read_exclusive: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      can_read_paid: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      priority_reading: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      trial_days: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('membership_plans', ['is_active', 'sort_order'], { name: 'ix_membership_plans_is_active_sort_order' });
    await queryInterface.addIndex('membership_plans', ['deleted_at'], { name: 'ix_membership_plans_deleted_at' });

    await queryInterface.createTable('plan_benefits', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      plan_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'membership_plans', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      label: { type: Sequelize.STRING(255), allowNull: false },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });

    await queryInterface.createTable('user_memberships', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      plan_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'membership_plans', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      status: { type: Sequelize.ENUM('pending', 'active', 'expired', 'cancelled', 'paused'), allowNull: false, defaultValue: 'pending' },
      source: { type: Sequelize.ENUM('purchase', 'gift', 'trial', 'admin', 'coupon'), allowNull: false, defaultValue: 'purchase' },
      started_at: { type: Sequelize.DATE, allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      auto_renew: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      cancelled_at: { type: Sequelize.DATE, allowNull: true },
      paused_at: { type: Sequelize.DATE, allowNull: true },
      free_unlocks_remaining: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      payment_transaction_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('user_memberships', ['user_id', 'status'], { name: 'ix_user_memberships_user_id_status' });
    await queryInterface.addIndex('user_memberships', ['status', 'expires_at'], { name: 'ix_user_memberships_status_expires_at' });

    await queryInterface.createTable('subscription_history', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      user_membership_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'user_memberships', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      plan_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'membership_plans', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      from_plan_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'membership_plans', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      action: { type: Sequelize.ENUM('subscribe', 'renew', 'upgrade', 'downgrade', 'cancel', 'pause', 'resume', 'expire', 'refund', 'gift'), allowNull: false },
      amount: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      note: { type: Sequelize.STRING(255), allowNull: true },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('subscription_history', ['user_id', 'created_at'], { name: 'ix_subscription_history_user_id_created_at' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('subscription_history');
    await queryInterface.dropTable('user_memberships');
    await queryInterface.dropTable('plan_benefits');
    await queryInterface.dropTable('membership_plans');
  },
};
