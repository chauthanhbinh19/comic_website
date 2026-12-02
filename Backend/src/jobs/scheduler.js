'use strict';
// Lightweight in-process job runner (no external queue). Each job is guarded against overlapping runs.
// For multiple app instances, run jobs on ONE instance (JOBS_ENABLED=true) or move them to a queue (BullMQ/Redis).
const logger = require('../utils/logger');
const chapters = require('../modules/chapters/chapters.service');
const books = require('../modules/books/books.service');
const membership = require('../modules/membership/membership.service');
const payments = require('../modules/payment/payment.service');
const notifications = require('../services/notification.service');
const { Op } = require('sequelize');

const status = {};
const JOBS = [
  { name: 'publish-scheduled-chapters', every: 60_000, run: () => chapters.publishDue() },
  { name: 'publish-scheduled-books', every: 60_000, run: () => books.publishScheduledBooks() },
  { name: 'expire-memberships', every: 5 * 60_000, run: () => membership.expireDue() },
  { name: 'remind-expiring-memberships', every: 6 * 3600_000, run: () => membership.remindExpiring(3) },
  { name: 'expire-pending-payments', every: 5 * 60_000, run: () => payments.expirePending() },
  { name: 'send-scheduled-campaigns', every: 60_000, run: () => notifications.runScheduledCampaigns() },
  { name: 'deliver-notification-emails', every: 2 * 60_000, run: () => notifications.deliverPendingEmails() },
  { name: 'prune-old-logs', every: 24 * 3600_000, run: async () => {
    const { ChapterView, LoginAttempt, SearchHistory } = require('../models');
    const old = d => new Date(Date.now() - d * 86400000);
    const a = await ChapterView.destroy({ where: { created_at: { [Op.lt]: old(90) } }, limit: 50000 });
    const b = await LoginAttempt.destroy({ where: { created_at: { [Op.lt]: old(90) } }, limit: 50000 });
    const c = await SearchHistory.destroy({ where: { created_at: { [Op.lt]: old(180) } }, limit: 50000 });
    return a + b + c;
  } },
];
const timers = [];

async function runJob(job) {
  const s = (status[job.name] ||= { runs: 0, failures: 0, running: false });
  if (s.running) return;
  s.running = true;
  const t0 = Date.now();
  try { s.last_result = await job.run(); s.last_error = null; } catch (e) { s.failures += 1; s.last_error = e.message; logger.error(`job ${job.name} failed`, { message: e.message }); }
  s.running = false; s.runs += 1; s.last_run_at = new Date().toISOString(); s.last_ms = Date.now() - t0;
}
function start() {
  for (const job of JOBS) { status[job.name] = { runs: 0, failures: 0, running: false, every_ms: job.every }; const t = setInterval(() => runJob(job), job.every); t.unref(); timers.push(t); }
  setTimeout(() => JOBS.forEach(runJob), 5000).unref();
  logger.info(`scheduler started with ${JOBS.length} jobs`);
}
const stop = () => timers.forEach(clearInterval);
const trigger = async name => { const job = JOBS.find(j => j.name === name); if (!job) return false; await runJob(job); return true; };
module.exports = { start, stop, status: () => status, trigger, names: JOBS.map(j => j.name) };
