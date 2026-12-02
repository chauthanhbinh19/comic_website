'use strict';
const { Op } = require('sequelize');
const { Book, BookAuthor, BookCategory, BookTag, BookAltTitle, Author, Category, Tag, Chapter, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { parsePagination, parseSort, likeEscape } = require('../../utils/pagination');
const { uniqueSlug } = require('../../utils/slug');
const audit = require('../../services/audit.service');
const { recountTagUsage } = require('../catalog/catalog');

const RELATIONS = [
  { model: Author, as: 'authors', through: { attributes: ['role'] }, required: false },
  { model: Category, as: 'categories', through: { attributes: [] }, required: false },
  { model: Tag, as: 'tags', through: { attributes: [] }, required: false },
  { model: BookAltTitle, as: 'alt_titles', required: false },
];
const SORT = ['id', 'title', 'created_at', 'updated_at', 'view_count', 'rating_avg', 'chapter_count', 'last_chapter_at', 'released_at'];

async function list(query) {
  const p = parsePagination(query);
  const where = {};
  if (query.q) { const l = `%${likeEscape(query.q)}%`; where[Op.or] = [{ title: { [Op.like]: l } }, { original_title: { [Op.like]: l } }, { slug: { [Op.like]: l } }]; }
  for (const f of ['content_type', 'status', 'publish_status', 'access_type', 'language', 'age_rating', 'is_featured', 'is_recommended', 'is_exclusive', 'is_hidden']) if (query[f] !== undefined) where[f] = query[f];
  const res = await Book.findAndCountAll({
    where, paranoid: !query.deleted, limit: p.limit, offset: p.offset, order: parseSort(query.sort, SORT), distinct: true,
    include: [{ model: Author, as: 'authors', through: { attributes: ['role'] }, required: false }, { model: Category, as: 'categories', through: { attributes: [] }, required: false }]
  });
  if (query.deleted) res.rows = res.rows.filter(r => r.deleted_at);
  return { ...res, ...p };
}
async function get(id) {
  const b = await Book.findByPk(id, { include: RELATIONS, paranoid: false });
  if (!b) throw ApiError.notFound('Không tìm thấy truyện');
  return b;
}

async function syncRelations(book, d, t) {
  if (d.authors) {
    const ids = d.authors.map(a => a.author_id);
    if (ids.length !== (await Author.count({ where: { id: ids }, transaction: t }))) throw ApiError.badRequest('Có tác giả không tồn tại');
    await BookAuthor.destroy({ where: { book_id: book.id }, transaction: t });
    const seen = new Set();
    await BookAuthor.bulkCreate(d.authors.filter(a => { const k = `${a.author_id}:${a.role}`; return seen.has(k) ? false : seen.add(k); }).map(a => ({ book_id: book.id, author_id: a.author_id, role: a.role || 'author' })), { transaction: t });
  }
  if (d.category_ids) {
    if (d.category_ids.length !== (await Category.count({ where: { id: d.category_ids }, transaction: t }))) throw ApiError.badRequest('Có thể loại không tồn tại');
    await BookCategory.destroy({ where: { book_id: book.id }, transaction: t });
    await BookCategory.bulkCreate([...new Set(d.category_ids)].map(category_id => ({ book_id: book.id, category_id })), { transaction: t });
  }
  let changedTags = [];
  if (d.tag_ids) {
    if (d.tag_ids.length !== (await Tag.count({ where: { id: d.tag_ids }, transaction: t }))) throw ApiError.badRequest('Có tag không tồn tại');
    const old = (await BookTag.findAll({ where: { book_id: book.id }, transaction: t })).map(x => x.tag_id);
    await BookTag.destroy({ where: { book_id: book.id }, transaction: t });
    await BookTag.bulkCreate([...new Set(d.tag_ids)].map(tag_id => ({ book_id: book.id, tag_id })), { transaction: t });
    changedTags = [...new Set([...old, ...d.tag_ids])];
  }
  if (d.alt_titles) {
    await BookAltTitle.destroy({ where: { book_id: book.id }, transaction: t });
    await BookAltTitle.bulkCreate([...new Set(d.alt_titles)].map(title => ({ book_id: book.id, title })), { transaction: t });
  }
  return changedTags;
}
const FIELDS = ['title', 'original_title', 'slug', 'description', 'content_type', 'chapter_format', 'cover_url', 'background_url', 'banner_url', 'language', 'country', 'source', 'publisher',
  'age_rating', 'audience', 'status', 'access_type', 'is_hidden', 'is_featured', 'is_recommended', 'is_exclusive', 'copyright_info', 'released_at'];
const pickFields = d => Object.fromEntries(FIELDS.filter(k => d[k] !== undefined).map(k => [k, d[k]]));

async function create(d, ctx) {
  const tags = await sequelize.transaction(async t => {
    const fields = pickFields(d);
    fields.slug = await uniqueSlug(Book, fields.slug || fields.title, { transaction: t });
    if (fields.content_type && !d.chapter_format) fields.chapter_format = ['novel', 'light_novel', 'web_novel'].includes(fields.content_type) ? 'text' : 'image';
    const book = await Book.create({ ...fields, publish_status: 'draft', created_by: ctx.actorId, updated_by: ctx.actorId }, { transaction: t });
    const ct = await syncRelations(book, d, t);
    d._id = book.id;
    return ct;
  });
  await recountTagUsage(tags);
  await audit.log(ctx, 'book.create', 'book', d._id, null, pickFields(d));
  return get(d._id);
}
async function update(id, d, ctx) {
  const book = await Book.findByPk(id);
  if (!book) throw ApiError.notFound('Không tìm thấy truyện');
  const before = book.toJSON();
  const tags = await sequelize.transaction(async t => {
    const fields = pickFields(d);
    if (fields.slug) fields.slug = await uniqueSlug(Book, fields.slug, { excludeId: id, transaction: t });
    await book.update({ ...fields, updated_by: ctx.actorId }, { transaction: t });
    return syncRelations(book, d, t);
  });
  await recountTagUsage(tags);
  await audit.log(ctx, 'book.update', 'book', id, before, pickFields(d));
  return get(id);
}
async function remove(id, ctx) {
  const book = await Book.findByPk(id);
  if (!book) throw ApiError.notFound('Không tìm thấy truyện');
  await sequelize.transaction(async t => { await Chapter.destroy({ where: { book_id: id }, transaction: t }); await book.destroy({ transaction: t }); });
  await audit.log(ctx, 'book.delete', 'book', id, book, null);
}
async function restore(id, ctx) {
  const book = await Book.findByPk(id, { paranoid: false });
  if (!book || !book.deleted_at) throw ApiError.notFound('Không có truyện đã xóa');
  await sequelize.transaction(async t => {
    await book.restore({ transaction: t });
    await Chapter.restore({ where: { book_id: id, deleted_at: { [Op.gte]: book.deleted_at } }, transaction: t });
  });
  await audit.log(ctx, 'book.restore', 'book', id, null, null);
  return get(id);
}
async function setPublish(id, action, ctx, publishAt) {
  const book = await Book.findByPk(id);
  if (!book) throw ApiError.notFound();
  const patch = {};
  if (action === 'publish') {
    if (!book.cover_url) throw ApiError.badRequest('Cần ảnh bìa trước khi xuất bản', undefined, 'MISSING_COVER');
    if (!book.description) throw ApiError.badRequest('Cần phần giới thiệu trước khi xuất bản', undefined, 'MISSING_DESCRIPTION');
    patch.publish_status = 'published'; patch.released_at = book.released_at || new Date();
  } else if (action === 'unpublish') patch.publish_status = 'unpublished';
  else if (action === 'schedule') { if (!publishAt || publishAt <= new Date()) throw ApiError.badRequest('Thời điểm hẹn giờ phải ở tương lai'); patch.publish_status = 'scheduled'; patch.released_at = publishAt; }
  await book.update(patch);
  await audit.log(ctx, `book.${action}`, 'book', id, null, patch);
  return get(id);
}
async function publishScheduledBooks() {
  const [n] = await Book.update({ publish_status: 'published' }, { where: { publish_status: 'scheduled', released_at: { [Op.lte]: new Date() } } });
  return n;
}
async function setFlags(id, flags, ctx) {
  const book = await Book.findByPk(id);
  if (!book) throw ApiError.notFound();
  const patch = Object.fromEntries(['is_hidden', 'is_featured', 'is_recommended', 'is_exclusive'].filter(k => flags[k] !== undefined).map(k => [k, flags[k]]));
  await book.update(patch);
  await audit.log(ctx, 'book.flags', 'book', id, null, patch);
  return book;
}
module.exports = { list, get, create, update, remove, restore, setPublish, setFlags, publishScheduledBooks };
