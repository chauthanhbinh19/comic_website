'use strict';
const { sequelize } = require('../../models');
const cache = require('../../utils/cache');
const ApiError = require('../../utils/ApiError');

const q = (sql, replacements = {}) => sequelize.query(sql, { replacements, type: 'SELECT' });
const one = async (sql, r) => (await q(sql, r))[0] || {};
const num = v => Number(v || 0);
const range = ({ from, to } = {}) => ({ from: from || new Date(Date.now() - 30 * 86400000), to: to || new Date() });

async function overview(filters = {}) {
  const r = range(filters);
  const key = `dash:overview:${r.from.toISOString().slice(0, 13)}:${r.to.toISOString().slice(0, 13)}:${filters.content_type || ''}:${filters.status || ''}`;
  return cache.remember(key, 60_000, async () => {
    const bookCond = `${filters.content_type ? 'AND content_type = :ct' : ''} ${filters.status ? 'AND status = :st' : ''}`;
    const rep = { ...r, ct: filters.content_type, st: filters.status };
    const [books, chapters, users, newUsers, activeUsers, members, rev, revToday, revWeek, revMonth, revYear, reads, views, unlocks, txn, buyers, topBooks, topRevenue, topChapters, recentTxn, recentUsers, alerts] = await Promise.all([
      one(`SELECT COUNT(*) total, SUM(publish_status='published') published, COALESCE(SUM(view_count),0) total_reads FROM books WHERE deleted_at IS NULL ${bookCond}`, rep),
      one(`SELECT COUNT(*) total, SUM(c.status='published') published FROM chapters c JOIN books b ON b.id=c.book_id AND b.deleted_at IS NULL WHERE c.deleted_at IS NULL ${bookCond.replace(/content_type/g, 'b.content_type').replace(/ status/g, ' b.status')}`, rep),
      one(`SELECT COUNT(*) total FROM users WHERE deleted_at IS NULL`),
      one(`SELECT COUNT(*) n FROM users WHERE deleted_at IS NULL AND created_at BETWEEN :from AND :to`, rep),
      one(`SELECT COUNT(*) n FROM users WHERE deleted_at IS NULL AND last_login_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`),
      one(`SELECT COUNT(DISTINCT user_id) paid_members, COUNT(*) active_memberships FROM user_memberships WHERE status='active' AND expires_at > NOW()`),
      one(`SELECT COALESCE(SUM(amount - refunded_amount),0) total, COUNT(*) n FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at BETWEEN :from AND :to`, rep),
      one(`SELECT COALESCE(SUM(amount - refunded_amount),0) total FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at >= CURDATE()`),
      one(`SELECT COALESCE(SUM(amount - refunded_amount),0) total FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)`),
      one(`SELECT COALESCE(SUM(amount - refunded_amount),0) total FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`),
      one(`SELECT COALESCE(SUM(amount - refunded_amount),0) total FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at >= DATE_FORMAT(CURDATE(), '%Y-01-01')`),
      one(`SELECT COUNT(*) n FROM reading_history WHERE created_at BETWEEN :from AND :to`, rep),
      one(`SELECT COUNT(*) total, COUNT(DISTINCT book_id) books FROM chapter_views WHERE counted = 1 AND created_at BETWEEN :from AND :to`, rep),
      one(`SELECT COUNT(*) n FROM chapter_purchases WHERE created_at BETWEEN :from AND :to`, rep),
      one(`SELECT SUM(status IN ('succeeded','partially_refunded','refunded')) ok, SUM(status IN ('failed','cancelled','expired')) failed, SUM(status='pending') pending FROM payment_transactions WHERE created_at BETWEEN :from AND :to`, rep),
      one(`SELECT COUNT(DISTINCT user_id) n FROM user_memberships WHERE source = 'purchase'`),
      q(`SELECT b.id, b.title, b.slug, COUNT(*) views FROM chapter_views v JOIN books b ON b.id = v.book_id WHERE v.counted=1 AND v.created_at BETWEEN :from AND :to ${bookCond.replace(/content_type/g, 'b.content_type').replace(/ status/g, ' b.status')} GROUP BY b.id ORDER BY views DESC LIMIT 10`, rep),
      q(`SELECT b.id, b.title, b.slug, SUM(p.price_paid) revenue, COUNT(*) unlocks FROM chapter_purchases p JOIN books b ON b.id = p.book_id WHERE p.status='active' AND p.created_at BETWEEN :from AND :to GROUP BY b.id ORDER BY revenue DESC LIMIT 10`, rep),
      q(`SELECT c.id, c.number, c.title, b.title book_title, b.slug, COUNT(*) views FROM chapter_views v JOIN chapters c ON c.id=v.chapter_id JOIN books b ON b.id=c.book_id WHERE v.counted=1 AND v.created_at BETWEEN :from AND :to GROUP BY c.id ORDER BY views DESC LIMIT 10`, rep),
      q(`SELECT p.code, p.purpose, p.provider, p.amount, p.status, p.created_at, u.email FROM payment_transactions p JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 10`),
      q(`SELECT h.created_at, u.id user_id, u.display_name, b.title book_title, c.number chapter FROM reading_history h JOIN users u ON u.id=h.user_id JOIN books b ON b.id=h.book_id JOIN chapters c ON c.id=h.chapter_id ORDER BY h.id DESC LIMIT 10`),
      alertsQuery(),
    ]);
    const activeUsersTotal = num(activeUsers.n);
    return {
      range: r,
      totals: {
        books: num(books.total), published_books: num(books.published), chapters: num(chapters.total), published_chapters: num(chapters.published), users: num(users.total), active_users_30d: activeUsersTotal, new_users: num(newUsers.n),
        paid_members: num(members.paid_members), active_memberships: num(members.active_memberships)
      },
      revenue: { range: num(rev.total), today: num(revToday.total), this_week: num(revWeek.total), this_month: num(revMonth.total), this_year: num(revYear.total) },
      reading: { reads_in_range: num(reads.n), total_book_views: num(books.reads), chapter_views_in_range: num(views.total), chapter_unlocks_in_range: num(unlocks.n) },
      transactions: { succeeded: num(txn.ok), failed: num(txn.failed), pending: num(txn.pending) },
      conversion_rate: num(users.total) ? Number((num(buyers.n) / num(users.total)).toFixed(4)) : 0,
      top_books_by_views: topBooks, top_books_by_revenue: topRevenue, top_chapters_by_views: topChapters, recent_transactions: recentTxn, recent_activity: recentUsers, alerts,
    };
  });
}
async function alertsQuery() {
  const [pendingReports, stuck, expiring, failed24h, lockedWallets] = await Promise.all([
    one(`SELECT COUNT(*) n FROM reports WHERE status IN ('open','reviewing')`),
    one(`SELECT COUNT(*) n FROM payment_transactions WHERE status='pending' AND created_at < DATE_SUB(NOW(), INTERVAL 1 HOUR)`),
    one(`SELECT COUNT(*) n FROM user_memberships WHERE status='active' AND expires_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 DAY)`),
    one(`SELECT COUNT(*) n FROM payment_transactions WHERE status='failed' AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)`),
    one(`SELECT COUNT(*) n FROM wallets WHERE status='frozen'`),
  ]);
  const out = [];
  if (num(pendingReports.n)) out.push({ level: 'info', code: 'REPORTS_OPEN', message: `${num(pendingReports.n)} báo cáo chờ xử lý` });
  if (num(stuck.n)) out.push({ level: 'warning', code: 'PAYMENTS_STUCK', message: `${num(stuck.n)} giao dịch chờ quá 1 giờ - cần đối soát` });
  if (num(failed24h.n) >= 20) out.push({ level: 'warning', code: 'PAYMENT_FAILURES', message: `${num(failed24h.n)} giao dịch thất bại trong 24h` });
  if (num(expiring.n)) out.push({ level: 'info', code: 'MEMBERSHIP_EXPIRING', message: `${num(expiring.n)} membership sắp hết hạn trong 3 ngày` });
  if (num(lockedWallets.n)) out.push({ level: 'info', code: 'WALLETS_FROZEN', message: `${num(lockedWallets.n)} ví đang bị khóa` });
  return out;
}

const FMT = { day: '%Y-%m-%d', month: '%Y-%m', year: '%Y', week: '%x-W%v' };
const SERIES = {
  revenue: i => `SELECT DATE_FORMAT(paid_at, '${FMT[i]}') bucket, COALESCE(SUM(amount - refunded_amount),0) value, COUNT(*) count FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at BETWEEN :from AND :to GROUP BY bucket ORDER BY bucket`,
  new_users: i => `SELECT DATE_FORMAT(created_at, '${FMT[i]}') bucket, COUNT(*) value FROM users WHERE deleted_at IS NULL AND created_at BETWEEN :from AND :to GROUP BY bucket ORDER BY bucket`,
  views: i => `SELECT DATE_FORMAT(created_at, '${FMT[i]}') bucket, COUNT(*) value, COUNT(DISTINCT viewer_hash) unique_viewers FROM chapter_views WHERE counted=1 AND created_at BETWEEN :from AND :to GROUP BY bucket ORDER BY bucket`,
  unlocks: i => `SELECT DATE_FORMAT(created_at, '${FMT[i]}') bucket, COUNT(*) value, COALESCE(SUM(price_paid),0) revenue FROM chapter_purchases WHERE created_at BETWEEN :from AND :to GROUP BY bucket ORDER BY bucket`,
  memberships: i => `SELECT DATE_FORMAT(created_at, '${FMT[i]}') bucket, SUM(action IN ('subscribe','upgrade')) new_subs, SUM(action='renew') renewals, SUM(action='expire') expired, SUM(action='cancel') cancelled FROM subscription_history WHERE created_at BETWEEN :from AND :to GROUP BY bucket ORDER BY bucket`,
  transactions: i => `SELECT DATE_FORMAT(created_at, '${FMT[i]}') bucket, SUM(status IN ('succeeded','partially_refunded','refunded')) succeeded, SUM(status IN ('failed','cancelled','expired')) failed FROM payment_transactions WHERE created_at BETWEEN :from AND :to GROUP BY bucket ORDER BY bucket`,
  engagement: i => `SELECT d.bucket, d.comments, COALESCE(r.ratings,0) ratings FROM (SELECT DATE_FORMAT(created_at, '${FMT[i]}') bucket, COUNT(*) comments FROM comments WHERE created_at BETWEEN :from AND :to GROUP BY bucket) d LEFT JOIN (SELECT DATE_FORMAT(created_at, '${FMT[i]}') bucket, COUNT(*) ratings FROM ratings WHERE created_at BETWEEN :from AND :to GROUP BY bucket) r ON r.bucket=d.bucket ORDER BY d.bucket`,
};
async function series(metric, { interval = 'day', from, to }) {
  if (!SERIES[metric]) throw ApiError.badRequest(`metric phải thuộc: ${Object.keys(SERIES).join(', ')}`);
  if (!FMT[interval]) throw ApiError.badRequest('interval không hợp lệ');
  const r = range({ from, to });
  if ((r.to - r.from) / 86400000 > 800) throw ApiError.badRequest('Khoảng thời gian tối đa ~800 ngày');
  return cache.remember(`dash:series:${metric}:${interval}:${r.from.toISOString().slice(0, 13)}:${r.to.toISOString().slice(0, 13)}`, 60_000, () => q(SERIES[metric](interval), r));
}

// ---------- detailed reports ----------
const REPORTS = {
  users: async r => ({
    by_status: await q(`SELECT status, COUNT(*) n FROM users WHERE deleted_at IS NULL GROUP BY status`), new_per_day: await q(`SELECT DATE(created_at) day, COUNT(*) n FROM users WHERE created_at BETWEEN :from AND :to GROUP BY day ORDER BY day`, r),
    verified_ratio: await one(`SELECT SUM(email_verified_at IS NOT NULL) verified, COUNT(*) total FROM users WHERE deleted_at IS NULL`)
  }),
  books: async r => ({
    by_type: await q(`SELECT content_type, COUNT(*) n FROM books WHERE deleted_at IS NULL GROUP BY content_type`), by_status: await q(`SELECT publish_status, COUNT(*) n FROM books WHERE deleted_at IS NULL GROUP BY publish_status`),
    top: await q(`SELECT b.id, b.title, COUNT(*) views FROM chapter_views v JOIN books b ON b.id=v.book_id WHERE v.counted=1 AND v.created_at BETWEEN :from AND :to GROUP BY b.id ORDER BY views DESC LIMIT 50`, r)
  }),
  chapters: async r => ({
    top: await q(`SELECT c.id, b.title book, c.number, COUNT(*) views FROM chapter_views v JOIN chapters c ON c.id=v.chapter_id JOIN books b ON b.id=c.book_id WHERE v.counted=1 AND v.created_at BETWEEN :from AND :to GROUP BY c.id ORDER BY views DESC LIMIT 50`, r),
    completion: await q(`SELECT c.id, b.title book, c.number, COUNT(*) readers, ROUND(AVG(p.completed_at IS NOT NULL)*100,1) completion_pct FROM reading_progress p JOIN chapters c ON c.id=p.chapter_id JOIN books b ON b.id=c.book_id WHERE p.last_read_at BETWEEN :from AND :to GROUP BY c.id HAVING readers >= 10 ORDER BY completion_pct DESC LIMIT 50`, r)
  }),
  reading: async r => ({
    per_day: await q(`SELECT DATE(created_at) day, COUNT(*) views, COUNT(DISTINCT viewer_hash) unique_viewers FROM chapter_views WHERE counted=1 AND created_at BETWEEN :from AND :to GROUP BY day ORDER BY day`, r),
    avg_session_seconds: await one(`SELECT ROUND(AVG(NULLIF(duration_seconds,0))) avg FROM reading_history WHERE created_at BETWEEN :from AND :to`, r)
  }),
  revenue: async r => ({
    by_purpose: await q(`SELECT purpose, COUNT(*) n, SUM(amount - refunded_amount) revenue FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at BETWEEN :from AND :to GROUP BY purpose`, r),
    by_provider: await q(`SELECT provider, COUNT(*) n, SUM(amount - refunded_amount) revenue FROM payment_transactions WHERE status IN ('succeeded','partially_refunded') AND paid_at BETWEEN :from AND :to GROUP BY provider`, r),
    chapter_unlock_revenue: await one(`SELECT COALESCE(SUM(price_paid),0) revenue, COUNT(*) n FROM chapter_purchases WHERE status='active' AND created_at BETWEEN :from AND :to`, r)
  }),
  memberships: async r => ({
    active_by_plan: await q(`SELECT p.name, COUNT(*) n FROM user_memberships m JOIN membership_plans p ON p.id=m.plan_id WHERE m.status='active' AND m.expires_at > NOW() GROUP BY p.id`),
    events: await q(`SELECT action, COUNT(*) n FROM subscription_history WHERE created_at BETWEEN :from AND :to GROUP BY action`, r)
  }),
  payments: async r => ({
    by_status: await q(`SELECT status, COUNT(*) n, SUM(amount) amount FROM payment_transactions WHERE created_at BETWEEN :from AND :to GROUP BY status`, r),
    by_provider: await q(`SELECT provider, status, COUNT(*) n FROM payment_transactions WHERE created_at BETWEEN :from AND :to GROUP BY provider, status`, r)
  }),
  ads: async () => ({
    banners: await q(`SELECT id, title, placement, impressions, clicks, ROUND(clicks / NULLIF(impressions,0) * 100, 2) ctr_pct, is_active FROM banners WHERE deleted_at IS NULL ORDER BY impressions DESC LIMIT 100`),
    coupons: await q(`SELECT code, used_count, usage_limit, is_active FROM coupons WHERE deleted_at IS NULL ORDER BY used_count DESC LIMIT 100`)
  }),
  engagement: async r => ({
    per_day: await q(`SELECT DATE(created_at) day, COUNT(*) comments FROM comments WHERE created_at BETWEEN :from AND :to GROUP BY day ORDER BY day`, r),
    favorites: await one(`SELECT SUM(is_favorite) favorites, SUM(is_following) follows FROM library_items`)
  }),
  conversion: async r => ({
    signups: num((await one(`SELECT COUNT(*) n FROM users WHERE created_at BETWEEN :from AND :to`, r)).n),
    signups_who_paid: num((await one(`SELECT COUNT(DISTINCT u.id) n FROM users u JOIN payment_transactions p ON p.user_id=u.id AND p.status IN ('succeeded','partially_refunded','refunded') WHERE u.created_at BETWEEN :from AND :to`, r)).n),
    signups_who_bought_membership: num((await one(`SELECT COUNT(DISTINCT u.id) n FROM users u JOIN user_memberships m ON m.user_id=u.id AND m.source='purchase' WHERE u.created_at BETWEEN :from AND :to`, r)).n)
  }),
  retention: async r => {
    const out = {};
    for (const d of [1, 7, 30]) {
      const row = await one(`SELECT COUNT(*) cohort, SUM(EXISTS (SELECT 1 FROM reading_history h WHERE h.user_id=u.id AND h.created_at >= DATE_ADD(u.created_at, INTERVAL :d DAY) AND h.created_at < DATE_ADD(u.created_at, INTERVAL :d1 DAY))) retained
        FROM users u WHERE u.deleted_at IS NULL AND u.created_at BETWEEN :from AND :to AND u.created_at < DATE_SUB(NOW(), INTERVAL :d1 DAY)`, { ...r, d, d1: d + 1 });
      out[`d${d}`] = { cohort: num(row.cohort), retained: num(row.retained), rate: num(row.cohort) ? Number((num(row.retained) / num(row.cohort)).toFixed(4)) : 0 };
    }
    return out;
  },
  returning_users: async r => one(`SELECT COUNT(*) returning_users FROM (SELECT user_id FROM reading_history WHERE created_at BETWEEN :from AND :to GROUP BY user_id HAVING COUNT(DISTINCT DATE(created_at)) >= 2) x`, r),
  drop_off: async r => q(`SELECT b.id, b.title, COUNT(*) readers, SUM(x.chapters >= 3) engaged, ROUND((1 - SUM(x.chapters >= 3)/COUNT(*))*100,1) drop_off_pct FROM (SELECT book_id, user_id, COUNT(DISTINCT chapter_id) chapters FROM reading_history WHERE created_at BETWEEN :from AND :to GROUP BY book_id, user_id) x JOIN books b ON b.id=x.book_id GROUP BY b.id HAVING readers >= 20 ORDER BY drop_off_pct DESC LIMIT 50`, r),
};
async function report(name, filters) {
  if (!REPORTS[name]) throw ApiError.badRequest(`Báo cáo không tồn tại. Có: ${Object.keys(REPORTS).join(', ')}`);
  return REPORTS[name](range(filters));
}
module.exports = { overview, series, report, REPORT_NAMES: Object.keys(REPORTS), SERIES_NAMES: Object.keys(SERIES) };
