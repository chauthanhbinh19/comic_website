'use strict';
// Shared building blocks for public book queries.
const { Op, literal } = require('sequelize');
const { sequelize } = require('../../models');

const CARD_ATTRS = ['id', 'title', 'slug', 'cover_url', 'content_type', 'status', 'chapter_count', 'view_count', 'rating_avg', 'rating_count', 'favorite_count',
  'last_chapter_at', 'released_at', 'access_type', 'is_exclusive', 'is_featured', 'age_rating', 'language'];

const esc = v => sequelize.escape(v);
const ids = arr => arr.map(Number).filter(Number.isInteger).join(',') || '0';

function ageOf(birthdate) {
  if (!birthdate) return null;
  const b = new Date(birthdate); const n = new Date();
  let a = n.getUTCFullYear() - b.getUTCFullYear();
  if (n.getUTCMonth() < b.getUTCMonth() || (n.getUTCMonth() === b.getUTCMonth() && n.getUTCDate() < b.getUTCDate())) a -= 1;
  return a;
}
const maxAgeRating = user => { const a = ageOf(user && user.birthdate); return a === null ? 16 : a >= 18 ? 18 : a >= 16 ? 16 : a >= 13 ? 13 : 0; };
const canSee = (rating, user) => rating === 'all' || Number(rating) <= maxAgeRating(user);
function ageWhere(user) {
  const max = maxAgeRating(user);
  return { age_rating: { [Op.in]: ['all', ...['13', '16', '18'].filter(r => Number(r) <= max)] } };
}
const visibleWhere = user => ({ publish_status: 'published', is_hidden: false, ...ageWhere(user) });

function textMatch(q) {
  const like = esc(`%${String(q).replace(/[\\%_]/g, m => `\\${m}`)}%`);
  return {
    [Op.or]: [
      { title: { [Op.like]: `%${q.replace(/[\\%_]/g, m => `\\${m}`)}%` } }, { original_title: { [Op.like]: `%${q.replace(/[\\%_]/g, m => `\\${m}`)}%` } },
      { id: { [Op.in]: literal(`(SELECT book_id FROM book_alt_titles WHERE title LIKE ${like})`) } },
      { id: { [Op.in]: literal(`(SELECT ba.book_id FROM book_authors ba JOIN authors a ON a.id = ba.author_id AND a.deleted_at IS NULL WHERE a.name LIKE ${like})`) } },
    ]
  };
}
const inCategories = list => ({ id: { [Op.in]: literal(`(SELECT book_id FROM book_categories WHERE category_id IN (${ids(list)}))`) } });
const inTags = list => ({ id: { [Op.in]: literal(`(SELECT book_id FROM book_tags WHERE tag_id IN (${ids(list)}))`) } });
const byAuthor = id => ({ id: { [Op.in]: literal(`(SELECT book_id FROM book_authors WHERE author_id = ${Number(id) | 0})`) } });

const SORTS = {
  views: [['view_count', 'DESC']], rating: [['rating_avg', 'DESC'], ['rating_count', 'DESC']], updated: [['last_chapter_at', 'DESC']],
  released: [['released_at', 'DESC']], chapters: [['chapter_count', 'DESC']], title: [['title', 'ASC']], favorites: [['favorite_count', 'DESC']],
};
module.exports = { CARD_ATTRS, visibleWhere, ageWhere, canSee, maxAgeRating, textMatch, inCategories, inTags, byAuthor, SORTS, esc };
