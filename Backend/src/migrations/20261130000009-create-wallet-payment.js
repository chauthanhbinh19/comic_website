'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('wallets', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, unique: true, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      balance: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      promo_balance: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      pending_balance: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      points: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'VND' },
      status: { type: Sequelize.ENUM('active', 'frozen'), allowNull: false, defaultValue: 'active' },
      version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });

    await queryInterface.createTable('payment_transactions', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      code: { type: Sequelize.STRING(64), unique: true, allowNull: false },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      purpose: { type: Sequelize.ENUM('topup', 'membership', 'chapter', 'other'), allowNull: false },
      provider: { type: Sequelize.ENUM('vnpay', 'momo', 'zalopay', 'stripe', 'manual'), allowNull: false },
      provider_txn_id: { type: Sequelize.STRING(128), allowNull: true },
      amount: { type: Sequelize.BIGINT, allowNull: false },
      discount_amount: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'VND' },
      status: { type: Sequelize.ENUM('pending', 'processing', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded', 'partially_refunded'), allowNull: false, defaultValue: 'pending' },
      idempotency_key: { type: Sequelize.STRING(128), unique: true, allowNull: true },
      reference_type: { type: Sequelize.STRING(32), allowNull: true },
      reference_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      description: { type: Sequelize.STRING(255), allowNull: true },
      ip: { type: Sequelize.STRING(64), allowNull: true },
      paid_at: { type: Sequelize.DATE, allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      failure_reason: { type: Sequelize.STRING(255), allowNull: true },
      refunded_amount: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      coupon_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('payment_transactions', ['provider', 'provider_txn_id'], { unique: true, name: 'ux_payment_transactions_provider_provider_txn_id' });
    await queryInterface.addIndex('payment_transactions', ['user_id', 'status', 'created_at'], { name: 'ix_payment_transactions_user_id_status_created_at' });
    await queryInterface.addIndex('payment_transactions', ['status', 'expires_at'], { name: 'ix_payment_transactions_status_expires_at' });
    await queryInterface.addIndex('payment_transactions', ['purpose', 'status'], { name: 'ix_payment_transactions_purpose_status' });

    await queryInterface.createTable('payment_events', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      payment_transaction_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'payment_transactions', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      provider: { type: Sequelize.STRING(32), allowNull: false },
      event_id: { type: Sequelize.STRING(128), allowNull: false },
      signature_valid: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      payload: { type: Sequelize.TEXT, allowNull: true },
      processed_at: { type: Sequelize.DATE, allowNull: true },
      error: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('payment_events', ['provider', 'event_id'], { unique: true, name: 'ux_payment_events_provider_event_id' });
    await queryInterface.addIndex('payment_events', ['payment_transaction_id'], { name: 'ix_payment_events_payment_transaction_id' });

    await queryInterface.createTable('wallet_transactions', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      wallet_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'wallets', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      type: { type: Sequelize.ENUM('topup', 'spend', 'refund', 'gift', 'adjust', 'reward', 'reversal'), allowNull: false },
      balance_type: { type: Sequelize.ENUM('main', 'promo', 'points'), allowNull: false, defaultValue: 'main' },
      amount: { type: Sequelize.BIGINT, allowNull: false },
      balance_before: { type: Sequelize.BIGINT, allowNull: false },
      balance_after: { type: Sequelize.BIGINT, allowNull: false },
      reference_type: { type: Sequelize.STRING(32), allowNull: true },
      reference_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      payment_transaction_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'payment_transactions', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      idempotency_key: { type: Sequelize.STRING(128), unique: true, allowNull: true },
      description: { type: Sequelize.STRING(255), allowNull: true },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('wallet_transactions', ['wallet_id', 'created_at'], { name: 'ix_wallet_transactions_wallet_id_created_at' });
    await queryInterface.addIndex('wallet_transactions', ['user_id', 'created_at'], { name: 'ix_wallet_transactions_user_id_created_at' });
    await queryInterface.addIndex('wallet_transactions', ['reference_type', 'reference_id'], { name: 'ix_wallet_transactions_reference_type_reference_id' });

    await queryInterface.createTable('chapter_purchases', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      chapter_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'chapters', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      book_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'books', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      price_paid: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      source: { type: Sequelize.ENUM('wallet', 'membership_unlock', 'admin', 'coupon'), allowNull: false, defaultValue: 'wallet' },
      wallet_transaction_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      status: { type: Sequelize.ENUM('active', 'refunded'), allowNull: false, defaultValue: 'active' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('chapter_purchases', ['user_id', 'chapter_id'], { unique: true, name: 'ux_chapter_purchases_user_id_chapter_id' });
    await queryInterface.addIndex('chapter_purchases', ['book_id', 'created_at'], { name: 'ix_chapter_purchases_book_id_created_at' });
    await queryInterface.addIndex('chapter_purchases', ['user_id', 'created_at'], { name: 'ix_chapter_purchases_user_id_created_at' });

    await queryInterface.createTable('invoices', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      code: { type: Sequelize.STRING(64), unique: true, allowNull: false },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      payment_transaction_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'payment_transactions', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      amount: { type: Sequelize.BIGINT, allowNull: false },
      tax_amount: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM('issued', 'void'), allowNull: false, defaultValue: 'issued' },
      issued_at: { type: Sequelize.DATE, allowNull: true },
      billing_info: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('invoices', ['user_id', 'created_at'], { name: 'ix_invoices_user_id_created_at' });

    await queryInterface.createTable('refunds', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      payment_transaction_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'payment_transactions', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      amount: { type: Sequelize.BIGINT, allowNull: false },
      reason: { type: Sequelize.STRING(255), allowNull: true },
      status: { type: Sequelize.ENUM('requested', 'approved', 'rejected', 'completed', 'failed'), allowNull: false, defaultValue: 'requested' },
      requested_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      processed_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      provider_refund_id: { type: Sequelize.STRING(128), allowNull: true },
      processed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('refunds', ['payment_transaction_id'], { name: 'ix_refunds_payment_transaction_id' });
    await queryInterface.addIndex('refunds', ['status'], { name: 'ix_refunds_status' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('refunds');
    await queryInterface.dropTable('invoices');
    await queryInterface.dropTable('chapter_purchases');
    await queryInterface.dropTable('wallet_transactions');
    await queryInterface.dropTable('payment_events');
    await queryInterface.dropTable('payment_transactions');
    await queryInterface.dropTable('wallets');
  },
};
