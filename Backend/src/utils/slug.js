'use strict';
const slugify = require('slugify');
const { Op } = require('sequelize');

const make = text => slugify(String(text), { lower: true, strict: true, locale: 'vi', trim: true }) || 'item';

async function uniqueSlug(Model, text, { excludeId, field = 'slug', transaction } = {}) {
  const base = make(text).slice(0, 150);
  let candidate = base;
  for (let i = 2; i < 1000; i += 1) {
    const where = { [field]: candidate };
    if (excludeId) where.id = { [Op.ne]: excludeId };
    const exists = await Model.count({ where, paranoid: false, transaction });
    if (!exists) return candidate;
    candidate = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}
module.exports = { make, uniqueSlug };
