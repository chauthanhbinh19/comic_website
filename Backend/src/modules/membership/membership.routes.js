'use strict';
const pub = require('express').Router();
const me = require('express').Router();
const admin = require('express').Router();
const c = require('./membership.controller');
const s = require('./membership.schema');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { rateLimit } = require('../../middlewares/rateLimit');

pub.get('/plans', c.plans);

me.get('/', c.current);
me.get('/history', validate(s.paging), c.history);
me.post('/quote', validate(s.quote), c.quote);
me.post('/subscribe/wallet', rateLimit({ windowMs: 60_000, max: 10 }), validate(s.subscribe), c.subscribeWallet);
me.post('/trial', validate(s.trial), c.trial);
me.put('/auto-renew', validate(s.autoRenew), c.autoRenew);
me.post('/pause', c.pause);
me.post('/resume', c.resume);

admin.get('/plans', requirePermission('membership.view'), validate(s.adminPlans), c.adminPlans);
admin.post('/plans', requirePermission('membership.manage'), validate(s.planCreate), c.planCreate);
admin.patch('/plans/:id', requirePermission('membership.manage'), validate(s.planUpdate, { partial: true }), c.planUpdate);
admin.delete('/plans/:id', requirePermission('membership.manage'), validate(s.id), c.planDelete);
admin.get('/members', requirePermission('membership.view'), validate(s.members), c.members);
admin.post('/users/:userId/gift', requirePermission('membership.gift'), validate(s.gift), c.gift);
admin.post('/users/:userId/extend', requirePermission('membership.manage'), validate(s.extend), c.extend);
admin.post('/users/:userId/cancel', requirePermission('membership.manage'), validate(s.userId), c.cancel);
module.exports = { pub, me, admin };
