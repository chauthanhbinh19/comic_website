'use strict';
const { ok, created, paged, noContent } = require('../../utils/response');
const { parsePagination } = require('../../utils/pagination');
const discovery = require('./discovery.service');
const reader = require('./reader.service');
const unlock = require('./unlock.service');
const social = require('../social/social.service');
const membership = require('../membership/membership.service');
const catalog = require('../catalog/catalog');
const { hasPermission } = require('../../middlewares/auth');
const { Chapter } = require('../../models');
const ApiError = require('../../utils/ApiError');

const ent = req => membership.entitlements(req.user && req.user.id);
const wrap = (res, out) => paged(res, out, out.page, out.limit);

// ----- public / optional auth -----
exports.home = async (req, res) => {
  const [sections, e] = await Promise.all([discovery.publicSections(req.user), ent(req)]);
  const banners = await discovery.banners(req.user, e);
  ok(res, { banners, ...sections, ...(req.user ? await discovery.personalized(req.user) : {}) });
};
exports.banners = async (req, res) => ok(res, await discovery.banners(req.user, await ent(req), req.valid.query.placement));
exports.trackBanner = async (req, res) => { await discovery.trackBanner(req.valid.params.id, req.valid.body.kind); noContent(res); };
exports.search = async (req, res) => wrap(res, await discovery.search(req.valid.query, req.user));
exports.suggest = async (req, res) => ok(res, await discovery.suggest(req.valid.query.q, req.user));
exports.book = async (req, res) => ok(res, await reader.bookDetail(req.valid.params.slug, req.user, await ent(req)));
exports.similar = async (req, res) => { const b = await reader.publicBook(req.valid.params.slug, req.user); ok(res, await discovery.similar(b.id, req.user)); };
exports.chapters = async (req, res) => wrap(res, await reader.chapterList(req.valid.params.slug, req.user, req.valid.query));
exports.readChapter = async (req, res) => {
  const isStaff = Boolean(req.auth && req.auth.scope === 'admin' && hasPermission(req, 'chapter.view'));
  ok(res, await reader.readChapter(req.valid.params.slug, req.valid.params.number, req.user, await ent(req), req.ctx, { isStaff }));
};
exports.categories = async (req, res) => ok(res, await catalog.categoryTree());
exports.tags = async (req, res) => ok(res, await catalog.popularTags());
exports.author = async (req, res) => ok(res, await discovery.authorPage(req.valid.params.slug, req.user, req.valid.query));

// ----- /me -----
exports.library = async (req, res) => wrap(res, await reader.library(req.user.id, req.valid.query));
exports.libraryPut = async (req, res) => ok(res, await reader.upsertLibrary(req.user.id, req.valid.params.bookId, req.valid.body));
exports.libraryDelete = async (req, res) => { await reader.removeFromLibrary(req.user.id, req.valid.params.bookId); noContent(res); };
exports.saveProgress = async (req, res) => ok(res, await reader.saveProgress(req.user, req.valid.body));
exports.progress = async (req, res) => ok(res, await reader.progressForBook(req.user.id, req.valid.params.bookId));
exports.history = async (req, res) => wrap(res, await reader.history(req.user.id, req.valid.query));
exports.clearHistory = async (req, res) => { await reader.clearHistory(req.user.id, req.valid.query.book_id); noContent(res); };
exports.bookmarks = async (req, res) => ok(res, await reader.bookmarks(req.user.id, req.valid.query.book_id));
exports.addBookmark = async (req, res) => created(res, await reader.addBookmark(req.user.id, req.valid.body));
exports.updateBookmark = async (req, res) => ok(res, await reader.updateBookmark(req.user.id, req.valid.params.id, req.valid.body));
exports.removeBookmark = async (req, res) => { await reader.removeBookmark(req.user.id, req.valid.params.id); noContent(res); };
exports.getSettings = async (req, res) => ok(res, await reader.getSettings(req.user.id));
exports.saveSettings = async (req, res) => ok(res, await reader.saveSettings(req.user.id, req.valid.body));
exports.searchHistory = async (req, res) => ok(res, await discovery.searchHistory(req.user.id));
exports.clearSearchHistory = async (req, res) => { await discovery.clearSearchHistory(req.user.id, req.query.keyword); noContent(res); };
exports.unlock = async (req, res) => ok(res, await unlock.unlockChapter(req.user.id, req.valid.params.id, req.valid.body, req.ctx));
exports.purchases = async (req, res) => wrap(res, await reader.purchases(req.user.id, req.valid.query));
exports.myStats = async (req, res) => ok(res, await reader.myStats(req.user.id));
exports.myComments = async (req, res) => wrap(res, await social.myComments(req.user.id, req.valid.query));
exports.myRatings = async (req, res) => wrap(res, await social.myRatings(req.user.id, req.valid.query));
exports.personalized = async (req, res) => ok(res, await discovery.personalized(req.user));

// ----- social -----
exports.rate = async (req, res) => ok(res, await social.rate(req.user.id, req.valid.params.bookId, req.valid.body));
exports.unrate = async (req, res) => { await social.removeRating(req.user.id, req.valid.params.bookId); noContent(res); };
exports.ratings = async (req, res) => { const b = await reader.publicBook(req.valid.params.slug, req.user); const out = await social.listRatings(b.id, req.valid.query); res.json({ success: true, data: out.rows, meta: { page: out.page, limit: out.limit, total: out.count, distribution: out.distribution } }); };
exports.commentAdd = async (req, res) => {
  const b = req.valid.body;
  if (!b.book_id && !b.chapter_id) throw ApiError.validation([{ field: 'book_id', message: 'Cần book_id hoặc chapter_id' }]);
  created(res, await social.addComment(req.user, b));
};
exports.commentList = async (req, res) => { const b = await reader.publicBook(req.valid.params.slug, req.user); wrap(res, await social.listComments({ book_id: b.id }, req.valid.query, req.user && req.user.id)); };
exports.commentListChapter = async (req, res) => {
  const ch = await Chapter.findOne({ where: { id: req.valid.params.id, status: 'published' }, attributes: ['id', 'book_id'] });
  if (!ch) throw ApiError.notFound();
  wrap(res, await social.listComments({ book_id: ch.book_id, chapter_id: ch.id }, req.valid.query, req.user && req.user.id));
};
exports.commentEdit = async (req, res) => ok(res, await social.editComment(req.user.id, req.valid.params.id, req.valid.body.content));
exports.commentDelete = async (req, res) => { await social.deleteComment(req.user.id, req.valid.params.id); noContent(res); };
exports.commentLike = async (req, res) => ok(res, await social.toggleLike(req.user.id, req.valid.params.id));
exports.report = async (req, res) => created(res, await social.report(req.user.id, req.valid.body));
exports.myReports = async (req, res) => wrap(res, await social.myReports(req.user.id, req.valid.query));
void parsePagination;
