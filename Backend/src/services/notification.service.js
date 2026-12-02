'use strict';
const { EventEmitter } = require('events');
const { Op } = require('sequelize');
const { Notification, NotificationPreference, NotificationCampaign, User, LibraryItem, UserMembership, sequelize } = require('../models');
const ApiError = require('../utils/ApiError');
const mail = require('./mail.service');

const bus = new EventEmitter();
bus.setMaxListeners(0);
const TYPES = ['chapter', 'reply', 'membership', 'payment', 'promotion', 'event', 'system'];

async function prefsFor(userIds, type) {
  const rows = await NotificationPreference.findAll({ where: { user_id: userIds, type } });
  return new Map(rows.map(r => [r.user_id, r]));
}

async function notifyMany(userIds, { type, title, body, link_url }, { transaction, campaignId, email = false } = {}) {
  if (!userIds.length) return 0;
  const prefs = await prefsFor(userIds, type);
  const rows = [];
  for (const uid of userIds) {
    const p = prefs.get(uid);
    if (p && !p.in_app) continue;
    rows.push({ user_id: uid, campaign_id: campaignId || null, type, title, body: body || null, link_url: link_url || null,
      email_status: email && (!p || p.email) ? 'pending' : 'none', push_status: 'none' });
  }
  if (!rows.length) return 0;
  for (let i = 0; i < rows.length; i += 1000) await Notification.bulkCreate(rows.slice(i, i + 1000), { transaction });
  const emit = () => rows.forEach(r => bus.emit(`user:${r.user_id}`, { type, title, body, link_url }));
  if (transaction) transaction.afterCommit(emit); else emit();
  return rows.length;
}
const notify = (userId, payload, opts) => notifyMany([userId], payload, opts);

async function list(userId, { page, limit, offset }, { unread, type }) {
  const where = { user_id: userId };
  if (unread) where.read_at = null;
  if (type) where.type = type;
  const res = await Notification.findAndCountAll({ where, order: [['id', 'DESC']], limit, offset });
  const unread_count = await Notification.count({ where: { user_id: userId, read_at: null } });
  return { ...res, unread_count };
}
const markRead = (userId, id) => Notification.update({ read_at: new Date() }, { where: { id, user_id: userId, read_at: null } });
const markAllRead = userId => Notification.update({ read_at: new Date() }, { where: { user_id: userId, read_at: null } });
const remove = async (userId, id) => { const n = await Notification.destroy({ where: { id, user_id: userId } }); if (!n) throw ApiError.notFound(); };

async function getPreferences(userId) {
  const rows = await NotificationPreference.findAll({ where: { user_id: userId } });
  const map = new Map(rows.map(r => [r.type, r]));
  return TYPES.map(type => ({ type, in_app: map.get(type)?.in_app ?? true, email: map.get(type)?.email ?? true, push: map.get(type)?.push ?? true }));
}
async function setPreferences(userId, items) {
  for (const it of items) {
    if (!TYPES.includes(it.type)) continue;
    const existing = await NotificationPreference.findOne({ where: { user_id: userId, type: it.type } });
    const data = { in_app: it.in_app ?? true, email: it.email ?? true, push: it.push ?? true };
    if (existing) await existing.update(data); else await NotificationPreference.create({ user_id: userId, type: it.type, ...data });
  }
  return getPreferences(userId);
}

// ----- notify followers of a book when a new chapter is published -----
async function notifyFollowers(book, chapter) {
  let lastId = 0;
  for (;;) {
    const rows = await LibraryItem.findAll({ where: { book_id: book.id, is_following: true, id: { [Op.gt]: lastId } }, attributes: ['id', 'user_id'], order: [['id', 'ASC']], limit: 1000 });
    if (!rows.length) break;
    lastId = rows[rows.length - 1].id;
    await notifyMany(rows.map(r => r.user_id), { type: 'chapter', title: `${book.title}: chương mới`, body: `Chương ${chapter.number}${chapter.title ? ` - ${chapter.title}` : ''} đã được đăng`, link_url: `/books/${book.slug}/chapters/${chapter.number}` });
  }
}

// ----- admin campaigns -----
async function audienceIds(campaign, userIds) {
  const now = new Date();
  if (campaign.audience === 'users') return userIds || [];
  if (campaign.audience === 'members') {
    const rows = await UserMembership.findAll({ where: { status: 'active', expires_at: { [Op.gt]: now } }, attributes: ['user_id'], group: ['user_id'] });
    return rows.map(r => r.user_id);
  }
  const rows = await User.findAll({ where: { status: 'active' }, attributes: ['id'] });
  const ids = rows.map(r => r.id);
  if (campaign.audience === 'free') {
    const m = new Set((await UserMembership.findAll({ where: { status: 'active', expires_at: { [Op.gt]: now } }, attributes: ['user_id'] })).map(r => r.user_id));
    return ids.filter(i => !m.has(i));
  }
  return ids;
}

async function createCampaign(data, ctx, userIds) {
  const c = await NotificationCampaign.create({ ...data, status: data.scheduled_at ? 'scheduled' : 'draft', created_by: ctx.actorId });
  if (!data.scheduled_at && data.send_now) await sendCampaign(c.id, userIds);
  return NotificationCampaign.findByPk(c.id);
}
async function sendCampaign(id, userIds) {
  const c = await NotificationCampaign.findByPk(id);
  if (!c) throw ApiError.notFound();
  if (['sent', 'sending', 'cancelled'].includes(c.status)) throw ApiError.conflict('Chiến dịch không thể gửi lại');
  await c.update({ status: 'sending' });
  try {
    const ids = await audienceIds(c, userIds);
    let sent = 0;
    for (let i = 0; i < ids.length; i += 2000) {
      sent += await notifyMany(ids.slice(i, i + 2000), { type: c.type, title: c.title, body: c.body, link_url: c.link_url }, { campaignId: c.id, email: c.channels.includes('email') });
    }
    await c.update({ status: 'sent', sent_count: sent });
  } catch (e) { await c.update({ status: 'failed' }); throw e; }
  return c;
}
async function cancelCampaign(id) {
  const [n] = await NotificationCampaign.update({ status: 'cancelled' }, { where: { id, status: { [Op.in]: ['draft', 'scheduled'] } } });
  if (!n) throw ApiError.conflict('Chỉ hủy được chiến dịch chưa gửi');
}
async function listCampaigns({ page, limit, offset }, { status }) {
  return NotificationCampaign.findAndCountAll({ where: status ? { status } : {}, order: [['id', 'DESC']], limit, offset });
}
async function runScheduledCampaigns() {
  const due = await NotificationCampaign.findAll({ where: { status: 'scheduled', scheduled_at: { [Op.lte]: new Date() } }, limit: 20 });
  for (const c of due) await sendCampaign(c.id).catch(() => {});
}

// ----- deliver queued emails (best effort) -----
async function deliverPendingEmails(limit = 100) {
  const rows = await Notification.findAll({ where: { email_status: 'pending' }, limit });
  for (const n of rows) {
    const u = await User.findByPk(n.user_id, { attributes: ['email'] });
    const ok = u?.email ? await mail.send({ to: u.email, subject: n.title, text: `${n.body || ''}\n${n.link_url || ''}` }) : false;
    await n.update({ email_status: ok ? 'sent' : 'failed' });
  }
}
void sequelize;
module.exports = { bus, TYPES, notify, notifyMany, list, markRead, markAllRead, remove, getPreferences, setPreferences, notifyFollowers,
  createCampaign, sendCampaign, cancelCampaign, listCampaigns, runScheduledCampaigns, deliverPendingEmails };
