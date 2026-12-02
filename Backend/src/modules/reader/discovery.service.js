'use strict';
const { Op, literal, fn, col } = require('sequelize');
const { Book, Author, Category, Tag, BookAltTitle, BookAuthor, Banner, Promotion, LibraryItem, ReadingHistory, ChapterView, SearchHistory, Chapter, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { parsePagination } = require('../../utils/pagination');
const cache = require('../../utils/cache');
const Q = require('./catalog.query');
const catalog = require('../catalog/catalog');

// Authors are attached with a second query: joining a many-to-many together with LIMIT would paginate joined rows, not books.
async function withAuthors(rows) {
  if (!rows.length) return rows;
  const links = await BookAuthor.findAll({ where: { book_id: rows.map(r => r.id) }, include: [{ model: Author, as: 'author', attributes: ['id', 'name', 'slug'] }] });
  const by = {};
  for (const l of links) if (l.author) (by[l.book_id] ||= []).push({ ...l.author.toJSON(), role: l.role });
  return rows.map(r => ({ ...r.toJSON(), authors: by[r.id] || [] }));
}

async function search(filters, user) {
  const p = parsePagination(filters, { defaultLimit: 20, maxLimit: 60 });
  const and = [Q.visibleWhere(user)];
  if (filters.q) and.push(Q.textMatch(filters.q));
  if (filters.category_ids?.length) and.push(Q.inCategories(filters.category_ids));
  if (filters.tag_ids?.length) and.push(Q.inTags(filters.tag_ids));
  if (filters.author_id) and.push(Q.byAuthor(filters.author_id));
  for (const f of ['content_type', 'status', 'language', 'age_rating', 'access_type']) if (filters[f]) and.push({ [f]: filters[f] });
  if (filters.is_exclusive !== undefined) and.push({ is_exclusive: filters.is_exclusive });
  if (filters.min_chapters) and.push({ chapter_count: { [Op.gte]: filters.min_chapters } });
  if (filters.free !== undefined) and.push(filters.free ? { access_type: 'free', is_exclusive: false } : { [Op.or]: [{ access_type: { [Op.ne]: 'free' } }, { is_exclusive: true }] });

  let order = Q.SORTS[filters.sort] || (filters.q ? null : Q.SORTS.updated);
  if (!order) { const prefix = Q.esc(`${filters.q.replace(/[\\%_]/g, m => `\\${m}`)}%`); order = [[literal(`CASE WHEN title LIKE ${prefix} THEN 0 ELSE 1 END`), 'ASC'], ['view_count', 'DESC']]; }
  const res = await Book.findAndCountAll({ where: { [Op.and]: and }, attributes: Q.CARD_ATTRS, order, limit: p.limit, offset: p.offset });
  res.rows = await withAuthors(res.rows);
  if (filters.q && user && p.page === 1) SearchHistory.create({ user_id: user.id, keyword: filters.q.slice(0, 191) }).catch(() => { });
  return { ...res, ...p };
}

async function suggest(q, user) {
  const like = `${q.replace(/[\\%_]/g, m => `\\${m}`)}%`;
  const [books, alts, authors] = await Promise.all([
    Book.findAll({ where: { [Op.and]: [Q.visibleWhere(user), { title: { [Op.like]: like } }] }, attributes: ['id', 'title', 'slug', 'cover_url'], order: [['view_count', 'DESC']], limit: 6 }),
    BookAltTitle.findAll({ where: { title: { [Op.like]: like } }, limit: 4, attributes: ['book_id', 'title'] }),
    Author.findAll({ where: { name: { [Op.like]: like }, status: 'active' }, attributes: ['id', 'name', 'slug'], limit: 4 }),
  ]);
  return { books, alt_titles: alts, authors };
}
async function searchHistory(userId) {
  const rows = await SearchHistory.findAll({ where: { user_id: userId }, attributes: ['keyword', [fn('MAX', col('created_at')), 'last']], group: ['keyword'], order: [[literal('last'), 'DESC']], limit: 20, raw: true });
  return rows.map(r => r.keyword);
}
const clearSearchHistory = async (userId, keyword) => SearchHistory.destroy({ where: { user_id: userId, ...(keyword ? { keyword } : {}) } });

// ---------------- homepage ----------------
const section = async (where, order, limit = 12) => withAuthors(await Book.findAll({ where, attributes: Q.CARD_ATTRS, order, limit }));

async function trendingIds(days = 3, limit = 20) {
  const since = new Date(Date.now() - days * 86400000);
  const rows = await ChapterView.findAll({ where: { created_at: { [Op.gt]: since }, counted: true }, attributes: ['book_id', [fn('COUNT', col('id')), 'n']], group: ['book_id'], order: [[literal('n'), 'DESC']], limit, raw: true });
  return rows.map(r => r.book_id);
}
async function publicSections(user) {
  const vis = Q.visibleWhere(user);
  const key = `home:${vis.age_rating[Op.in].join('')}`;
  return cache.remember(key, 60_000, async () => {
    const now = new Date();
    const tIds = await cache.remember('home:trending-ids', 300_000, () => trendingIds());
    const [featured, latest, newest, trendingRaw, mostRead, topRated, completed, recommended, exclusive, free, categories, promotions] = await Promise.all([
      section({ ...vis, is_featured: true }, [['updated_at', 'DESC']]),
      section({ ...vis, chapter_count: { [Op.gt]: 0 } }, [['last_chapter_at', 'DESC']], 18),
      section({ ...vis, released_at: { [Op.ne]: null } }, [['released_at', 'DESC']]),
      tIds.length ? section({ ...vis, id: tIds }, [['view_count', 'DESC']]) : [],
      section(vis, [['view_count', 'DESC']]),
      section({ ...vis, rating_count: { [Op.gte]: 5 } }, [['rating_avg', 'DESC'], ['rating_count', 'DESC']]),
      section({ ...vis, status: 'completed' }, [['rating_avg', 'DESC']]),
      section({ ...vis, is_recommended: true }, [['updated_at', 'DESC']]),
      section({ ...vis, is_exclusive: true }, [['last_chapter_at', 'DESC']]),
      section({ ...vis, access_type: 'free', is_exclusive: false, chapter_count: { [Op.gt]: 0 } }, [['view_count', 'DESC']]),
      catalog.categoryTree(),
      Promotion.findAll({ where: { is_active: true, starts_at: { [Op.lte]: now }, ends_at: { [Op.gte]: now } }, order: [['ends_at', 'ASC']], limit: 5 }),
    ]);
    const order = new Map(tIds.map((id, i) => [id, i]));
    return {
      featured, latest_updates: latest, new_releases: newest, trending: trendingRaw.sort((a, b) => order.get(a.id) - order.get(b.id)), most_read: mostRead, top_rated: topRated,
      completed, recommended, members_only: exclusive, free, categories, promotions
    };
  });
}
async function banners(user, entitlements, placement = 'home_hero') {
  const now = new Date();
  const audience = !user ? ['all', 'guest'] : entitlements.active ? ['all', 'member'] : ['all', 'free'];
  const rows = await Banner.findAll({ where: { is_active: true, placement, audience, [Op.and]: [{ [Op.or]: [{ starts_at: null }, { starts_at: { [Op.lte]: now } }] }, { [Op.or]: [{ ends_at: null }, { ends_at: { [Op.gte]: now } }] }] }, order: [['sort_order', 'ASC']] });
  return rows.filter(b => (b.impression_limit === null || Number(b.impressions) < Number(b.impression_limit)) && (b.click_limit === null || Number(b.clicks) < Number(b.click_limit)));
}
const trackBanner = async (id, kind) => Banner.increment({ [kind === 'click' ? 'clicks' : 'impressions']: 1 }, { where: { id } });

// ---------------- personalization ----------------
async function topCategoryIds(userId) {
  const rows = await sequelize.query(
    `SELECT bc.category_id AS id, COUNT(*) AS n FROM (
        SELECT DISTINCT book_id FROM library_items WHERE user_id = :u
        UNION SELECT DISTINCT book_id FROM (SELECT book_id FROM reading_history WHERE user_id = :u ORDER BY id DESC LIMIT 200) h
     ) x JOIN book_categories bc ON bc.book_id = x.book_id GROUP BY bc.category_id ORDER BY n DESC LIMIT 5`,
    { replacements: { u: userId }, type: 'SELECT' });
  return rows.map(r => r.id);
}
async function personalized(user) {
  const [continueReading, cats] = await Promise.all([
    LibraryItem.findAll({
      where: { user_id: user.id, shelf: 'reading' }, order: [['last_read_at', 'DESC']], limit: 10,
      include: [{ model: Book, as: 'book', attributes: Q.CARD_ATTRS }, { model: Chapter, as: 'last_chapter', attributes: ['id', 'number', 'title'] }]
    }),
    topCategoryIds(user.id),
  ]);
  let recommended = [];
  if (cats.length) {
    const seen = (await LibraryItem.findAll({ where: { user_id: user.id }, attributes: ['book_id'] })).map(r => r.book_id);
    recommended = await section({ [Op.and]: [Q.visibleWhere(user), Q.inCategories(cats), ...(seen.length ? [{ id: { [Op.notIn]: seen } }] : [])] }, [['rating_avg', 'DESC'], ['view_count', 'DESC']], 12);
  }
  return { continue_reading: continueReading, recommended_for_you: recommended };
}
// "similar books": share categories/tags
async function similar(bookId, user, limit = 10) {
  const rows = await sequelize.query(
    `SELECT b.id, COUNT(*) score FROM (SELECT category_id AS k, 'c' t FROM book_categories WHERE book_id = :b UNION ALL SELECT tag_id, 't' FROM book_tags WHERE book_id = :b) src
     JOIN (SELECT book_id, category_id AS k, 'c' t FROM book_categories UNION ALL SELECT book_id, tag_id, 't' FROM book_tags) o ON o.k = src.k AND o.t = src.t AND o.book_id <> :b
     JOIN books b ON b.id = o.book_id AND b.publish_status='published' AND b.is_hidden = 0 AND b.deleted_at IS NULL GROUP BY b.id ORDER BY score DESC LIMIT :l`,
    { replacements: { b: bookId, l: limit }, type: 'SELECT' });
  if (!rows.length) return [];
  const books = await Book.findAll({ where: { id: rows.map(r => r.id), ...Q.ageWhere(user) }, attributes: Q.CARD_ATTRS });
  const score = new Map(rows.map(r => [r.id, Number(r.score)]));
  return books.sort((a, b) => score.get(b.id) - score.get(a.id));
}
const authorPage = async (slug, user, query) => {
  const a = await Author.findOne({ where: { slug, status: 'active' } });
  if (!a) throw ApiError.notFound('Không tìm thấy tác giả');
  const books = await search({ ...query, author_id: a.id }, user);
  return { author: a, books };
};
void BookAuthor; void ReadingHistory;
module.exports = { search, suggest, searchHistory, clearSearchHistory, publicSections, banners, trackBanner, personalized, similar, authorPage };
