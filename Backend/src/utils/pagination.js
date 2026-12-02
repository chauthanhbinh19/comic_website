'use strict';
function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit;
  limit = Math.min(limit, maxLimit);
  return { page, limit, offset: (page - 1) * limit };
}
// sort=-created_at,title -> [['created_at','DESC'],['title','ASC']] (whitelisted fields only)
function parseSort(sort, allowed, fallback = [['id', 'DESC']]) {
  if (!sort) return fallback;
  const out = [];
  for (const part of String(sort).split(',')) {
    const desc = part.startsWith('-');
    const field = part.replace(/^-/, '');
    if (allowed.includes(field)) out.push([field, desc ? 'DESC' : 'ASC']);
  }
  return out.length ? out : fallback;
}
const likeEscape = s => String(s).replace(/[\\%_]/g, m => `\\${m}`);
module.exports = { parsePagination, parseSort, likeEscape };
