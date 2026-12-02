'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('notification_campaigns', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      title: { type: Sequelize.STRING(255), allowNull: false },
      body: { type: Sequelize.TEXT, allowNull: true },
      type: { type: Sequelize.ENUM('chapter', 'reply', 'membership', 'payment', 'promotion', 'event', 'system'), allowNull: false, defaultValue: 'system' },
      link_url: { type: Sequelize.STRING(500), allowNull: true },
      audience: { type: Sequelize.ENUM('all', 'members', 'free', 'users'), allowNull: false, defaultValue: 'all' },
      channels: { type: Sequelize.STRING(64), allowNull: false, defaultValue: 'in_app' },
      scheduled_at: { type: Sequelize.DATE, allowNull: true },
      status: { type: Sequelize.ENUM('draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled'), allowNull: false, defaultValue: 'draft' },
      sent_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('notification_campaigns', ['status', 'scheduled_at'], { name: 'ix_notification_campaigns_status_scheduled_at' });

    await queryInterface.createTable('notifications', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      campaign_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'notification_campaigns', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      type: { type: Sequelize.ENUM('chapter', 'reply', 'membership', 'payment', 'promotion', 'event', 'system'), allowNull: false },
      title: { type: Sequelize.STRING(255), allowNull: false },
      body: { type: Sequelize.TEXT, allowNull: true },
      link_url: { type: Sequelize.STRING(500), allowNull: true },
      read_at: { type: Sequelize.DATE, allowNull: true },
      email_status: { type: Sequelize.ENUM('none', 'pending', 'sent', 'failed'), allowNull: false, defaultValue: 'none' },
      push_status: { type: Sequelize.ENUM('none', 'pending', 'sent', 'failed'), allowNull: false, defaultValue: 'none' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('notifications', ['user_id', 'read_at', 'created_at'], { name: 'ix_notifications_user_id_read_at_created_at' });
    await queryInterface.addIndex('notifications', ['campaign_id'], { name: 'ix_notifications_campaign_id' });

    await queryInterface.createTable('notification_preferences', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      type: { type: Sequelize.STRING(32), allowNull: false },
      in_app: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      email: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      push: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('notification_preferences', ['user_id', 'type'], { unique: true, name: 'ux_notification_preferences_user_id_type' });

    await queryInterface.createTable('audit_logs', {
      id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      actor_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      actor_type: { type: Sequelize.ENUM('admin', 'user', 'system'), allowNull: false, defaultValue: 'admin' },
      action: { type: Sequelize.STRING(64), allowNull: false },
      entity_type: { type: Sequelize.STRING(64), allowNull: true },
      entity_id: { type: Sequelize.STRING(64), allowNull: true },
      before_data: { type: Sequelize.TEXT, allowNull: true },
      after_data: { type: Sequelize.TEXT, allowNull: true },
      ip: { type: Sequelize.STRING(64), allowNull: true },
      user_agent: { type: Sequelize.STRING(255), allowNull: true },
      request_id: { type: Sequelize.STRING(64), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('audit_logs', ['actor_id', 'created_at'], { name: 'ix_audit_logs_actor_id_created_at' });
    await queryInterface.addIndex('audit_logs', ['entity_type', 'entity_id'], { name: 'ix_audit_logs_entity_type_entity_id' });
    await queryInterface.addIndex('audit_logs', ['action', 'created_at'], { name: 'ix_audit_logs_action_created_at' });

    await queryInterface.createTable('system_settings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      key_name: { type: Sequelize.STRING(128), unique: true, allowNull: false },
      value: { type: Sequelize.TEXT, allowNull: true },
      group_name: { type: Sequelize.STRING(64), allowNull: false, defaultValue: 'general' },
      is_secret: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('system_settings', ['group_name'], { name: 'ix_system_settings_group_name' });

    await queryInterface.createTable('cms_pages', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      slug: { type: Sequelize.STRING(191), unique: true, allowNull: false },
      title: { type: Sequelize.STRING(255), allowNull: false },
      content: { type: Sequelize.TEXT("long"), allowNull: true },
      type: { type: Sequelize.ENUM('page', 'policy', 'faq', 'about'), allowNull: false, defaultValue: 'page' },
      seo_title: { type: Sequelize.STRING(255), allowNull: true },
      seo_description: { type: Sequelize.STRING(500), allowNull: true },
      is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    }, { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
    await queryInterface.addIndex('cms_pages', ['deleted_at'], { name: 'ix_cms_pages_deleted_at' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('cms_pages');
    await queryInterface.dropTable('system_settings');
    await queryInterface.dropTable('audit_logs');
    await queryInterface.dropTable('notification_preferences');
    await queryInterface.dropTable('notifications');
    await queryInterface.dropTable('notification_campaigns');
  },
};
