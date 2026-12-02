'use strict';
const { AuditLog } = require('../models');
const logger = require('../utils/logger');

const clip = v => {
  if (v === undefined || v === null) return null;
  const s = JSON.stringify(logger.redact(typeof v.toJSON === 'function' ? v.toJSON() : v));
  return s.length > 60000 ? `${s.slice(0, 60000)}…[truncated]` : s;
};

// Never throws: auditing must not break business flow.
async function log(ctx = {}, action, entityType, entityId, before, after, { actorType = 'admin', transaction } = {}) {
  try {
    await AuditLog.create({
      actor_id: ctx.actorId || null, actor_type: ctx.actorId ? actorType : 'system', action, entity_type: entityType || null,
      entity_id: entityId !== undefined && entityId !== null ? String(entityId) : null,
      before_data: clip(before), after_data: clip(after), ip: ctx.ip || null, user_agent: ctx.userAgent || null, request_id: ctx.requestId || null,
    }, { transaction });
  } catch (e) { logger.error('audit log failed', { message: e.message }); }
}

async function list({ page, limit, offset }, { actor_id, entity_type, entity_id, action, from, to }) {
  const { Op } = require('sequelize');
  const where = {};
  if (actor_id) where.actor_id = actor_id;
  if (entity_type) where.entity_type = entity_type;
  if (entity_id) where.entity_id = String(entity_id);
  if (action) where.action = { [Op.like]: `${action}%` };
  if (from || to) where.created_at = { ...(from && { [Op.gte]: from }), ...(to && { [Op.lte]: to }) };
  return AuditLog.findAndCountAll({ where, order: [['id', 'DESC']], limit, offset });
}
module.exports = { log, list };
