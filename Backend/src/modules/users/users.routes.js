'use strict';
const me = require('express').Router();
const admin = require('express').Router();
const c = require('./users.controller');
const s = require('./users.schema');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');
const { imageUploader } = require('../../middlewares/upload');

const avatar = imageUploader('avatars', { maxFiles: 1 });
// /me
me.get('/', c.me);
me.patch('/', validate(s.updateProfile), c.update);
me.post('/avatar', ...avatar.single('avatar'), c.avatar);
me.post('/delete', validate(s.deleteAccount), c.remove);
me.get('/export', c.export);

// /admin/users
admin.get('/', requirePermission('user.view'), validate(s.adminList), c.adminList);
admin.get('/:id', requirePermission('user.view'), validate(s.id), c.adminDetail);
admin.patch('/:id', requirePermission('user.update'), validate(s.adminUpdate), c.adminUpdate);
admin.post('/:id/status', requirePermission('user.lock'), validate(s.status), c.setStatus);
admin.delete('/:id', requirePermission('user.delete'), validate(s.id), c.adminDelete);
admin.post('/:id/restore', requirePermission('user.delete'), validate(s.id), c.adminRestore);
admin.post('/:id/force-logout', requirePermission('user.lock'), validate(s.id), c.forceLogout);
admin.get('/:id/note', requirePermission('user.view'), validate(s.id), c.getNote);
admin.put('/:id/note', requirePermission('user.note'), validate(s.note), c.addNote);
admin.get('/:id/:tab', requirePermission('user.view'), validate(s.tab), c.tab);
module.exports = { me, admin };
