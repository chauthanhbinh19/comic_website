'use strict';
require('../docs/recorder'); // must come first: instruments express.Router for OpenAPI generation
const express = require('express');
const { authenticate, requireStaff } = require('../middlewares/auth');
const { rateLimit } = require('../middlewares/rateLimit');

const auth = require('../modules/auth/auth.routes');
const users = require('../modules/users/users.routes');
const rbac = require('../modules/rbac/rbac.routes');
const catalog = require('../modules/catalog/catalog');
const books = require('../modules/books/books.routes');
const chapters = require('../modules/chapters/chapters.routes');
const reader = require('../modules/reader/reader.routes');
const membership = require('../modules/membership/membership.routes');
const wallet = require('../modules/wallet/wallet.routes');
const payment = require('../modules/payment/payment.routes');
const promotion = require('../modules/promotion/promotion.routes');
const notification = require('../modules/notification/notification.routes');
const moderation = require('../modules/moderation/moderation.routes');
const dashboard = require('../modules/dashboard/dashboard.routes');
const cms = require('../modules/cms/cms.routes');
const system = require('../modules/system/system.routes');

const api = express.Router();

// ---- public ----
api.use('/', system.pub);
api.use('/', cms.pub);
api.use('/auth', auth);
api.use('/membership', membership.pub);
api.use('/webhooks', payment.webhooks);

// ---- authenticated readers ----
const authed = express.Router();
authed.use(authenticate);
authed.use('/me/membership', membership.me);
authed.use('/me/wallet', wallet.me);
authed.use('/me/notifications', notification.me);
authed.use('/me', reader.me);
authed.use('/me', users.me);
authed.use('/payments', payment.me);
authed.use('/coupons', promotion.me);
authed.use('/', reader.actions);
api.use('/', authed);

// ---- admin ----
const admin = express.Router();
admin.use(authenticate);
admin.use(requireStaff);
admin.use(rateLimit({ windowMs: 60_000, max: 600, keyFn: req => `admin:${req.user.id}` }));
admin.use('/dashboard', dashboard);
admin.use('/', chapters); // /books/:bookId/chapters, /chapters/...
admin.use('/books', books);
admin.use('/authors', catalog.authorRouter);
admin.use('/categories', catalog.categoryRouter);
admin.use('/tags', catalog.tagRouter);
admin.use('/users', users.admin);
admin.use('/rbac', rbac);
admin.use('/membership', membership.admin);
admin.use('/wallets', wallet.admin);
admin.use('/payments', payment.admin);
admin.use('/', promotion.admin); // /coupons /promotions /banners /banned-keywords
admin.use('/notifications', notification.admin);
admin.use('/moderation', moderation);
admin.use('/cms', cms.admin);
admin.use('/system', system.admin);
api.use('/admin', admin);

// ---- public catalog (optional auth) goes last so it never shadows the routes above ----
api.use('/', reader.pub);
module.exports = api;
