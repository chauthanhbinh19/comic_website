'use strict';
const { Op } = require('sequelize');
const { Book, Author, Category, Tag, BookAltTitle, Chapter, ChapterContent, ChapterImage, ChapterPurchase, ChapterView, LibraryItem, ReadingProgress, ReadingHistory,
  Bookmark, ReaderSetting, Rating, sequelize } = require('../../models');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { parsePagination } = require('../../utils/pagination');
const { sha256 } = require('../../utils/crypto');
const membership = require('../membership/membership.service');
const { evaluateChapterAccess } = require('./access.policy');
const Q = require('./catalog.query');
const { hasPermission } = require('../../middlewares/auth');

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|headless|python-requests|curl\//i;

async function publicBook(slug, user, { forStaff = false } = {}) {
  const book = await Book.findOne({
    where: { slug, ...(forStaff ? {} : { publish_status: 'published', is_hidden: false }) },
    include: [{ model: Author, as: 'authors', attributes: ['id', 'name', 'slug', 'avatar_url', 'is_verified'], through: { attributes: ['role'] } },
    { model: Category, as: 'categories', attributes: ['id', 'name', 'slug'], through: { attributes: [] } }, { model: Tag, as: 'tags', attributes: ['id', 'name', 'slug'], through: { attributes: [] } },
    { model: BookAltTitle, as: 'alt_titles', attributes: ['title'] }]
  });
  if (!book) throw ApiError.notFound('Không tìm thấy truyện');
  if (!forStaff && !Q.canSee(book.age_rating, user)) throw new ApiError(403, 'AGE_RESTRICTED', `Truyện giới hạn độ tuổi ${book.age_rating}+`);
  return book;
}

async function bookDetail(slug, user, ent) {
  const book = await publicBook(slug, user);
  const out = book.toJSON();
  const [first, latest] = await Promise.all([
    Chapter.findOne({ where: { book_id: book.id, status: 'published' }, order: [['sort_order', 'ASC'], ['number', 'ASC']], attributes: ['id', 'number', 'title'] }),
    Chapter.findOne({ where: { book_id: book.id, status: 'published' }, order: [['sort_order', 'DESC'], ['number', 'DESC']], attributes: ['id', 'number', 'title', 'published_at'] }),
  ]);
  out.first_chapter = first; out.latest_chapter = latest;
  out.chapter_counts = { free: await Chapter.count({ where: { book_id: book.id, status: 'published', access_type: 'free' } }), total: book.chapter_count };
  if (user) {
    const [lib, rating, progress] = await Promise.all([
      LibraryItem.findOne({ where: { user_id: user.id, book_id: book.id }, include: [{ model: Chapter, as: 'last_chapter', attributes: ['id', 'number', 'title'] }] }),
      Rating.findOne({ where: { user_id: user.id, book_id: book.id } }),
      ReadingProgress.findOne({ where: { user_id: user.id, book_id: book.id }, order: [['last_read_at', 'DESC']], include: [{ model: Chapter, as: 'chapter', attributes: ['id', 'number', 'title'] }] }),
    ]);
    out.me = { library: lib, rating, continue_from: progress, membership_active: ent.active };
  }
  return out;
}

async function chapterList(slug, user, query) {
  const book = await publicBook(slug, user);
  const p = parsePagination(query, { defaultLimit: 100, maxLimit: 500 });
  const dir = query.order === 'desc' ? 'DESC' : 'ASC';
  const res = await Chapter.findAndCountAll({
    where: { book_id: book.id, status: 'published' }, attributes: ['id', 'number', 'title', 'access_type', 'required_tier', 'price', 'published_at', 'page_count', 'word_count'],
    order: [['sort_order', dir], ['number', dir]], limit: p.limit, offset: p.offset
  });
  const ent = await membership.entitlements(user && user.id);
  let purchased = new Set(); let read = new Set();
  if (user && res.rows.length) {
    const ids = res.rows.map(r => r.id);
    purchased = new Set((await ChapterPurchase.findAll({ where: { user_id: user.id, chapter_id: ids, status: 'active' }, attributes: ['chapter_id'] })).map(r => r.chapter_id));
    read = new Set((await ReadingProgress.findAll({ where: { user_id: user.id, chapter_id: ids }, attributes: ['chapter_id', 'completed_at'] })).filter(r => r.completed_at).map(r => r.chapter_id));
  }
  const rows = res.rows.map(c => {
    const a = evaluateChapterAccess({ book, chapter: c, entitlements: ent, purchased: purchased.has(c.id) });
    return { ...c.toJSON(), locked: !a.allowed, access_reason: a.reason, read: read.has(c.id) };
  });
  return { rows, count: res.count, ...p };
}

async function neighbours(chapter) {
  const base = { book_id: chapter.book_id, status: 'published' };
  const [prev, next] = await Promise.all([
    Chapter.findOne({ where: { ...base, [Op.or]: [{ sort_order: { [Op.lt]: chapter.sort_order } }, { sort_order: chapter.sort_order, number: { [Op.lt]: chapter.number } }] }, order: [['sort_order', 'DESC'], ['number', 'DESC']], attributes: ['id', 'number', 'title'] }),
    Chapter.findOne({ where: { ...base, [Op.or]: [{ sort_order: { [Op.gt]: chapter.sort_order } }, { sort_order: chapter.sort_order, number: { [Op.gt]: chapter.number } }] }, order: [['sort_order', 'ASC'], ['number', 'ASC']], attributes: ['id', 'number', 'title'] }),
  ]);
  return { prev, next };
}

/** Counts a view at most once per viewer / chapter / dedupe window; ignores bots. */
async function recordView(chapter, user, ctx) {
  if (BOT.test(ctx.userAgent || '')) return false;
  const viewer = sha256(user ? `u:${user.id}` : `ip:${ctx.ip}|${ctx.userAgent}`);
  const since = new Date(Date.now() - env.viewDedupeMinutes * 60_000);
  const dupe = await ChapterView.count({ where: { chapter_id: chapter.id, viewer_hash: viewer, created_at: { [Op.gt]: since } } });
  await ChapterView.create({ chapter_id: chapter.id, book_id: chapter.book_id, user_id: user ? user.id : null, viewer_hash: viewer, ip: ctx.ip, counted: !dupe });
  if (dupe) return false;
  await Promise.all([Chapter.increment({ view_count: 1 }, { where: { id: chapter.id } }), Book.increment({ view_count: 1 }, { where: { id: chapter.book_id } })]);
  return true;
}

async function readChapter(slug, number, user, ent, ctx, { isStaff = false } = {}) {
  const book = await publicBook(slug, user, { forStaff: isStaff });
  const chapter = await Chapter.findOne({ where: { book_id: book.id, number, ...(isStaff ? {} : { status: 'published' }) } });
  if (!chapter) throw ApiError.notFound('Không tìm thấy chương');
  if (book.age_rating === '18' && !isStaff && !user) throw ApiError.unauthorized('Cần đăng nhập để đọc nội dung 18+', 'LOGIN_REQUIRED');
  const purchased = user ? Boolean(await ChapterPurchase.count({ where: { user_id: user.id, chapter_id: chapter.id, status: 'active' } })) : false;
  const access = evaluateChapterAccess({ book, chapter, entitlements: ent, purchased, isStaff });
  const nav = await neighbours(chapter);
  const meta = { id: chapter.id, number: chapter.number, title: chapter.title, access_type: chapter.access_type, price: chapter.price, page_count: chapter.page_count, word_count: chapter.word_count };
  const bookMeta = { id: book.id, title: book.title, slug: book.slug, content_type: book.content_type, chapter_format: book.chapter_format };
  if (!access.allowed) throw new ApiError(403, 'CHAPTER_LOCKED', 'Bạn chưa có quyền đọc chương này', { access, chapter: meta, book: bookMeta, ...nav, login_required: !user });

  const [content, images] = await Promise.all([ChapterContent.findOne({ where: { chapter_id: chapter.id } }),
  ChapterImage.findAll({ where: { chapter_id: chapter.id }, order: [['page_number', 'ASC']], attributes: ['id', 'page_number', 'image_url', 'width', 'height'] })]);
  let progress = null;
  if (user && !isStaff) {
    await trackRead(user, book, chapter, ctx);
    progress = await ReadingProgress.findOne({ where: { user_id: user.id, chapter_id: chapter.id } });
  }
  if (!isStaff) recordView(chapter, user, ctx).catch(() => { });
  return { book: bookMeta, chapter: meta, access, content: content ? { body: content.body, format: content.format } : null, images, estimated_read_minutes: Math.max(1, Math.ceil((chapter.word_count || 0) / 220)), progress, ...nav };
}

// history + automatic library entry
async function trackRead(user, book, chapter, ctx) {
  const since = new Date(Date.now() - env.viewDedupeMinutes * 60_000);
  const recent = await ReadingHistory.count({ where: { user_id: user.id, chapter_id: chapter.id, created_at: { [Op.gt]: since } } });
  if (!recent) await ReadingHistory.create({ user_id: user.id, book_id: book.id, chapter_id: chapter.id });
  const [item, made] = await LibraryItem.findOrCreate({ where: { user_id: user.id, book_id: book.id }, defaults: { user_id: user.id, book_id: book.id, shelf: 'reading', last_chapter_id: chapter.id, last_read_at: new Date() } });
  if (!made) await item.update({ last_chapter_id: chapter.id, last_read_at: new Date(), shelf: item.shelf === 'plan' ? 'reading' : item.shelf });
  void ctx;
}

async function saveProgress(user, { chapter_id, percent, page_number, scroll_position, device_id, duration_seconds }) {
  const chapter = await Chapter.findOne({ where: { id: chapter_id, status: 'published' }, attributes: ['id', 'book_id'] });
  if (!chapter) throw ApiError.notFound('Chương không tồn tại');
  const now = new Date();
  const data = { percent, page_number: page_number ?? null, scroll_position: scroll_position ?? null, device_id: device_id || null, last_read_at: now };
  const [row, made] = await ReadingProgress.findOrCreate({ where: { user_id: user.id, chapter_id }, defaults: { user_id: user.id, book_id: chapter.book_id, chapter_id, ...data, completed_at: percent >= 95 ? now : null } });
  if (!made) await row.update({ ...data, completed_at: row.completed_at || (percent >= 95 ? now : null) });
  await LibraryItem.update({ last_chapter_id: chapter_id, last_read_at: now }, { where: { user_id: user.id, book_id: chapter.book_id } });
  if (duration_seconds > 0) {
    const h = await ReadingHistory.findOne({ where: { user_id: user.id, chapter_id }, order: [['id', 'DESC']] });
    if (h) await h.update({ duration_seconds: Math.min(h.duration_seconds + duration_seconds, 6 * 3600) });
  }
  return row;
}
const progressForBook = (userId, bookId) => ReadingProgress.findOne({ where: { user_id: userId, book_id: bookId }, order: [['last_read_at', 'DESC']], include: [{ model: Chapter, as: 'chapter', attributes: ['id', 'number', 'title'] }] });

// ---------- library ----------
async function library(userId, query) {
  const p = parsePagination(query, { defaultLimit: 30, maxLimit: 100 });
  const where = { user_id: userId };
  if (query.shelf) where.shelf = query.shelf;
  if (query.following !== undefined) where.is_following = query.following;
  if (query.favorite !== undefined) where.is_favorite = query.favorite;
  const bookWhere = query.q ? { title: { [Op.like]: `%${query.q.replace(/[\\%_]/g, m => `\\${m}`)}%` } } : undefined;
  const order = query.sort === 'title' ? [[{ model: Book, as: 'book' }, 'title', 'ASC']] : query.sort === 'manual' ? [['sort_order', 'ASC']] : [['last_read_at', 'DESC'], ['id', 'DESC']];
  const res = await LibraryItem.findAndCountAll({
    where, limit: p.limit, offset: p.offset, order,
    include: [{ model: Book, as: 'book', attributes: Q.CARD_ATTRS, where: bookWhere, required: Boolean(bookWhere) }, { model: Chapter, as: 'last_chapter', attributes: ['id', 'number', 'title'] }]
  });
  return { ...res, ...p };
}
async function upsertLibrary(userId, bookId, patch) {
  const book = await Book.findOne({ where: { id: bookId, publish_status: 'published' }, attributes: ['id'] });
  if (!book) throw ApiError.notFound('Truyện không tồn tại');
  return sequelize.transaction(async t => {
    const [item] = await LibraryItem.findOrCreate({ where: { user_id: userId, book_id: bookId }, defaults: { user_id: userId, book_id: bookId, shelf: patch.shelf || 'plan' }, transaction: t, lock: t.LOCK.UPDATE });
    const d = { follow_count: 0, favorite_count: 0 };
    if (patch.is_following !== undefined && patch.is_following !== item.is_following) d.follow_count = patch.is_following ? 1 : -1;
    if (patch.is_favorite !== undefined && patch.is_favorite !== item.is_favorite) d.favorite_count = patch.is_favorite ? 1 : -1;
    await item.update(patch, { transaction: t });
    if (d.follow_count) await Book.increment({ follow_count: d.follow_count }, { where: { id: bookId }, transaction: t });
    if (d.favorite_count) await Book.increment({ favorite_count: d.favorite_count }, { where: { id: bookId }, transaction: t });
    return item;
  });
}
async function removeFromLibrary(userId, bookId) {
  await sequelize.transaction(async t => {
    const item = await LibraryItem.findOne({ where: { user_id: userId, book_id: bookId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!item) throw ApiError.notFound();
    if (item.is_following) await Book.increment({ follow_count: -1 }, { where: { id: bookId }, transaction: t });
    if (item.is_favorite) await Book.increment({ favorite_count: -1 }, { where: { id: bookId }, transaction: t });
    await item.destroy({ transaction: t });
  });
}
const history = async (userId, query) => {
  const p = parsePagination(query, { defaultLimit: 30, maxLimit: 100 });
  const res = await ReadingHistory.findAndCountAll({
    where: { user_id: userId }, order: [['id', 'DESC']], limit: p.limit, offset: p.offset,
    include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'slug', 'cover_url'] }, { model: Chapter, as: 'chapter', attributes: ['id', 'number', 'title'] }]
  });
  return { ...res, ...p };
};
const clearHistory = (userId, bookId) => ReadingHistory.destroy({ where: { user_id: userId, ...(bookId ? { book_id: bookId } : {}) } });

// ---------- bookmarks ----------
const bookmarks = (userId, bookId) => Bookmark.findAll({
  where: { user_id: userId, ...(bookId ? { book_id: bookId } : {}) }, order: [['id', 'DESC']], limit: 500,
  include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'slug'] }, { model: Chapter, as: 'chapter', attributes: ['id', 'number', 'title'] }]
});
async function addBookmark(userId, d) {
  const ch = await Chapter.findOne({ where: { id: d.chapter_id, status: 'published' }, attributes: ['id', 'book_id'] });
  if (!ch) throw ApiError.notFound('Chương không tồn tại');
  if ((await Bookmark.count({ where: { user_id: userId } })) >= 2000) throw ApiError.badRequest('Đã đạt giới hạn bookmark');
  return Bookmark.create({ user_id: userId, book_id: ch.book_id, chapter_id: ch.id, page_number: d.page_number ?? null, scroll_position: d.scroll_position ?? null, note: d.note || null });
}
async function updateBookmark(userId, id, d) {
  const b = await Bookmark.findOne({ where: { id, user_id: userId } });
  if (!b) throw ApiError.notFound();
  return b.update({ note: d.note ?? b.note });
}
async function removeBookmark(userId, id) { if (!(await Bookmark.destroy({ where: { id, user_id: userId } }))) throw ApiError.notFound(); }

// ---------- settings ----------
async function getSettings(userId) {
  const s = await ReaderSetting.findOne({ where: { user_id: userId } });
  const parse = v => { try { return v ? JSON.parse(v) : null; } catch { return null; } };
  return { novel: parse(s && s.novel_settings), comic: parse(s && s.comic_settings) };
}
async function saveSettings(userId, { novel, comic }) {
  const [s] = await ReaderSetting.findOrCreate({ where: { user_id: userId }, defaults: { user_id: userId } });
  const patch = {};
  if (novel) patch.novel_settings = JSON.stringify(novel);
  if (comic) patch.comic_settings = JSON.stringify(comic);
  await s.update(patch);
  return getSettings(userId);
}
void hasPermission;
// ---------- "my activity" (profile page) ----------
async function purchases(userId, query) {
  const p = parsePagination(query, { defaultLimit: 30, maxLimit: 100 });
  const res = await ChapterPurchase.findAndCountAll({
    where: { user_id: userId, status: 'active' }, order: [['id', 'DESC']], limit: p.limit, offset: p.offset,
    include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'slug', 'cover_url'] }, { model: Chapter, as: 'chapter', attributes: ['id', 'number', 'title'] }]
  });
  return { ...res, ...p };
}
async function myStats(userId) {
  const q = (sql) => sequelize.query(sql, { replacements: { u: userId }, type: 'SELECT' });
  const [[tot], perDay, [done], [fav]] = await Promise.all([
    q('SELECT COUNT(*) reads, COUNT(DISTINCT book_id) books, COALESCE(SUM(duration_seconds),0) seconds FROM reading_history WHERE user_id = :u'),
    q('SELECT DATE(created_at) day, COUNT(*) reads FROM reading_history WHERE user_id = :u AND created_at > DATE_SUB(NOW(), INTERVAL 30 DAY) GROUP BY day ORDER BY day'),
    q('SELECT COUNT(*) n FROM reading_progress WHERE user_id = :u AND completed_at IS NOT NULL'),
    q('SELECT SUM(is_favorite) favorites, SUM(is_following) following, COUNT(*) library FROM library_items WHERE user_id = :u'),
  ]);
  // consecutive-day reading streak ending today or yesterday
  const days = new Set((await q('SELECT DISTINCT DATE_FORMAT(created_at, "%Y-%m-%d") d FROM reading_history WHERE user_id = :u AND created_at > DATE_SUB(NOW(), INTERVAL 120 DAY)')).map(r => r.d));
  let streak = 0;
  for (let i = 0; i < 120; i += 1) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    if (days.has(d)) streak += 1; else if (i > 0) break;
  }
  return {
    reads: Number(tot.reads), books: Number(tot.books), seconds: Number(tot.seconds), chapters_completed: Number(done.n), favorites: Number(fav.favorites || 0),
    following: Number(fav.following || 0), library: Number(fav.library || 0), streak_days: streak, per_day: perDay
  };
}
module.exports = {
  purchases, myStats, publicBook, bookDetail, chapterList, readChapter, saveProgress, progressForBook, library, upsertLibrary, removeFromLibrary, history, clearHistory,
  bookmarks, addBookmark, updateBookmark, removeBookmark, getSettings, saveSettings, recordView
};
