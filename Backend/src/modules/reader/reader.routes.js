'use strict';
const pub = require('express').Router();
const me = require('express').Router();
const c = require('./reader.controller');
const s = require('./reader.schema');
const { validate } = require('../../utils/validator');
const { optionalAuth } = require('../../middlewares/auth');
const { rateLimit } = require('../../middlewares/rateLimit');

// ---- public (optional login) ----
pub.use(optionalAuth);
pub.get('/home', c.home);
pub.get('/banners', validate(s.banners), c.banners);
pub.post('/banners/:id/track', rateLimit({ windowMs: 60_000, max: 60 }), validate(s.track), c.trackBanner);
pub.get('/search', validate(s.search), c.search);
pub.get('/search/suggest', rateLimit({ windowMs: 10_000, max: 30 }), validate(s.suggest), c.suggest);
pub.get('/books', validate(s.search), c.search);
pub.get('/books/:slug', validate(s.slug), c.book);
pub.get('/books/:slug/similar', validate(s.slug), c.similar);
pub.get('/books/:slug/chapters', validate(s.chapters), c.chapters);
pub.get('/books/:slug/chapters/:number', validate(s.read), c.readChapter);
pub.get('/books/:slug/ratings', validate(s.ratings), c.ratings);
pub.get('/books/:slug/comments', validate(s.commentList), c.commentList);
pub.get('/chapters/:id/comments', validate(s.commentListChapter), c.commentListChapter);
pub.get('/categories', c.categories);
pub.get('/tags', c.tags);
pub.get('/authors/:slug', validate(s.authorPage), c.author);

// ---- authenticated reader (mounted under /me and root, see routes/index.js) ----
me.get('/home', c.personalized);
me.get('/library', validate(s.library), c.library);
me.put('/library/:bookId', validate(s.libraryPut), c.libraryPut);
me.delete('/library/:bookId', validate(s.bookParam), c.libraryDelete);
me.put('/progress', rateLimit({ windowMs: 60_000, max: 120 }), validate(s.progress), c.saveProgress);
me.get('/progress/:bookId', validate(s.bookParam), c.progress);
me.get('/history', validate(s.history), c.history);
me.delete('/history', validate(s.historyClear), c.clearHistory);
me.get('/bookmarks', validate(s.bookmarkList), c.bookmarks);
me.post('/bookmarks', validate(s.bookmarkAdd), c.addBookmark);
me.patch('/bookmarks/:id', validate(s.bookmarkUpdate), c.updateBookmark);
me.delete('/bookmarks/:id', validate(s.id), c.removeBookmark);
me.get('/reader-settings', c.getSettings);
me.put('/reader-settings', validate(s.settings), c.saveSettings);
me.get('/search-history', c.searchHistory);
me.delete('/search-history', c.clearSearchHistory);
me.get('/reports', validate(s.paging), c.myReports);
me.get('/purchases', validate(s.paging), c.purchases);
me.get('/stats', c.myStats);
me.get('/comments', validate(s.paging), c.myComments);
me.get('/ratings', validate(s.paging), c.myRatings);

const actions = require('express').Router(); // authenticated, mounted at API root
actions.post('/chapters/:id/unlock', rateLimit({ windowMs: 60_000, max: 30 }), validate(s.unlock), c.unlock);
actions.put('/books/:bookId/rating', validate(s.rate), c.rate);
actions.delete('/books/:bookId/rating', validate(s.bookParam), c.unrate);
actions.post('/comments', validate(s.commentAdd), c.commentAdd);
actions.patch('/comments/:id', validate(s.commentEdit), c.commentEdit);
actions.delete('/comments/:id', validate(s.id), c.commentDelete);
actions.post('/comments/:id/like', validate(s.id), c.commentLike);
actions.post('/reports', rateLimit({ windowMs: 60_000, max: 10 }), validate(s.report), c.report);
module.exports = { pub, me, actions };
