'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      email: { type: Sequelize.STRING(191), unique: true, allowNull: true },
      phone: { type: Sequelize.STRING(32), unique: true, allowNull: true },
      username: { type: Sequelize.STRING(64), unique: true, allowNull: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: true },
      display_name: { type: Sequelize.STRING(128), allowNull: true },
      avatar_url: { type: Sequelize.STRING(500), allowNull: true },
      avatar_public_id: { type: Sequelize.STRING(255), allowNull: true },
      birthdate: { type: Sequelize.DATEONLY, allowNull: true },
      role_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'roles', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
      status: { type: Sequelize.ENUM('pending', 'active', 'locked', 'banned'), allowNull: false, defaultValue: 'pending' },
      locked_reason: { type: Sequelize.STRING(255), allowNull: true },
      locked_until: { type: Sequelize.DATE, allowNull: true },
      email_verified_at: { type: Sequelize.DATE, allowNull: true },
      phone_verified_at: { type: Sequelize.DATE, allowNull: true },
      google_id: { type: Sequelize.STRING(64), unique: true, allowNull: true },
      token_version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      last_login_at: { type: Sequelize.DATE, allowNull: true },
      last_login_ip: { type: Sequelize.STRING(64), allowNull: true },
      admin_note: { type: Sequelize.TEXT, allowNull: true },
      privacy_settings: { type: Sequelize.TEXT, allowNull: true },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('users', ['status'], { name: 'ix_users_status' });
    await queryInterface.addIndex('users', ['role_id'], { name: 'ix_users_role_id' });
    await queryInterface.addIndex('users', ['created_at'], { name: 'ix_users_created_at' });
    await queryInterface.addIndex('users', ['deleted_at'], { name: 'ix_users_deleted_at' });

    await queryInterface.createTable('refresh_tokens', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      token_hash: { type: Sequelize.STRING(64), unique: true, allowNull: false },
      family_id: { type: Sequelize.STRING(36), allowNull: false },
      device_id: { type: Sequelize.STRING(64), allowNull: true },
      device_name: { type: Sequelize.STRING(128), allowNull: true },
      user_agent: { type: Sequelize.STRING(255), allowNull: true },
      ip: { type: Sequelize.STRING(64), allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      last_used_at: { type: Sequelize.DATE, allowNull: true },
      revoked_at: { type: Sequelize.DATE, allowNull: true },
      replaced_by_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('refresh_tokens', ['user_id', 'revoked_at'], { name: 'ix_refresh_tokens_user_id_revoked_at' });
    await queryInterface.addIndex('refresh_tokens', ['family_id'], { name: 'ix_refresh_tokens_family_id' });
    await queryInterface.addIndex('refresh_tokens', ['expires_at'], { name: 'ix_refresh_tokens_expires_at' });

    await queryInterface.createTable('auth_tokens', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      type: { type: Sequelize.ENUM('email_verify', 'password_reset', 'phone_verify'), allowNull: false },
      token_hash: { type: Sequelize.STRING(64), unique: true, allowNull: false },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      used_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('auth_tokens', ['user_id', 'type'], { name: 'ix_auth_tokens_user_id_type' });

    await queryInterface.createTable('login_attempts', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      identifier: { type: Sequelize.STRING(191), allowNull: true },
      ip: { type: Sequelize.STRING(64), allowNull: true },
      success: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      reason: { type: Sequelize.STRING(64), allowNull: true },
      user_agent: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('login_attempts', ['identifier', 'created_at'], { name: 'ix_login_attempts_identifier_created_at' });
    await queryInterface.addIndex('login_attempts', ['ip', 'created_at'], { name: 'ix_login_attempts_ip_created_at' });
    await queryInterface.addIndex('login_attempts', ['user_id', 'created_at'], { name: 'ix_login_attempts_user_id_created_at' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('login_attempts');
    await queryInterface.dropTable('auth_tokens');
    await queryInterface.dropTable('refresh_tokens');
    await queryInterface.dropTable('users');
  },
};
