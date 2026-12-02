'use strict';
const router = require('express').Router();
const c = require('./rbac.controller');
const s = require('./rbac.schema');
const { validate } = require('../../utils/validator');
const { requirePermission } = require('../../middlewares/auth');

router.get('/permissions', requirePermission('role.view'), c.permissions);
router.get('/roles', requirePermission('role.view'), c.roles);
router.get('/roles/:id', requirePermission('role.view'), validate(s.id), c.role);
router.post('/roles', requirePermission('role.manage'), validate(s.create), c.createRole);
router.patch('/roles/:id', requirePermission('role.manage'), validate(s.update), c.updateRole);
router.delete('/roles/:id', requirePermission('role.manage'), validate(s.id), c.deleteRole);

router.get('/staff', requirePermission('staff.view'), validate(s.staffList), c.staffList);
router.post('/staff', requirePermission('staff.create'), validate(s.staffCreate), c.staffCreate);
router.put('/staff/:id/role', requirePermission('staff.update'), validate(s.staffRole), c.staffRole);
module.exports = router;
