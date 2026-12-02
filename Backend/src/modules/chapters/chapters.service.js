'use strict';
const { Op, fn, col } = require('sequelize');
const { Book, Chapter, ChapterContent, ChapterContentVersion, ChapterImage, Report, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { parsePagination } = require('../../utils/pagination');
const { sanitizeHtml, countWords } = require('../../utils/sanitize');
const audit = require('../../services/audit.service');
const notif = require('../../services/notification.service');
const { deleteImage } = require('../../middlewares/upload');

const META = ['number', 'title', 'sort_order', 'access_type', 'required_tier', 'price'];

async function recomputeBook(bookId, t) {
  const [count, last] = await Promise.all([
    Chapter.count({ where: { book_id: bookId, status: 'published' }, transaction: t }),
    Chapter.max('published_at', { where: { book_id: bookId, status: 'published' }, transaction: t }),
  ]);
  await Book.update({ chapter_count: count, last_chapter_at: last || null }, { where: { id: bookId }, transaction: t });
}
async function recomputeImages(chapterId, t) {
  const rows = await ChapterImage.findAll({ where: { chapter_id: chapterId }, attributes: [[fn('COUNT', col('id')), 'n'], [fn('COALESCE', fn('SUM', col('size_bytes')), 0), 'bytes']], raw: true, transaction: t });
  await Chapter.update({ page_count: Number(rows[0].n), total_size_bytes: Number(rows[0].bytes) }, { where: { id: chapterId }, transaction: t });
}
async function bookOrThrow(bookId, t) {
  const b = await Book.findByPk(bookId, { transaction: t });
  if (!b) throw ApiError.notFound('Không tìm thấy truyện');
  return b;
}
const bodyOf = (book, d) => (d.content === undefined ? undefined : d.content_format === 'plain' ? d.content : sanitizeHtml(d.content));

function validatePriceRules(d, current = {}) {
  const type = d.access_type ?? current.access_type ?? 'free';
  const price = d.price ?? current.price ?? 0;
  if (type === 'paid' && !(price > 0)) throw ApiError.badRequest('Chương trả phí cần giá > 0', undefined, 'PRICE_REQUIRED');
  if (type !== 'paid' && d.price > 0) throw ApiError.badRequest('Chỉ chương trả phí mới có giá', undefined, 'PRICE_NOT_ALLOWED');
}

async function createInTx(book, d, ctx, t) {
  validatePriceRules(d);
  if (await Chapter.count({ where: { book_id: book.id, number: d.number }, paranoid: false, transaction: t })) throw ApiError.conflict(`Chương ${d.number} đã tồn tại`, 'CHAPTER_EXISTS');
  const body = bodyOf(book, d);
  const chapter = await Chapter.create({
    book_id: book.id, number: d.number, title: d.title || null, sort_order: d.sort_order ?? Math.ceil(d.number * 10), access_type: d.access_type || 'free', required_tier: d.required_tier || 0,
    price: d.price || 0, status: 'draft', word_count: body ? countWords(body) : 0, created_by: ctx.actorId, updated_by: ctx.actorId,
  }, { transaction: t });
  if (body !== undefined) await ChapterContent.create({ chapter_id: chapter.id, body, format: d.content_format || 'html' }, { transaction: t });
  await ChapterContentVersion.create({ chapter_id: chapter.id, version: 1, title: chapter.title, body: body || null, edited_by: ctx.actorId, note: 'Tạo mới' }, { transaction: t });
  return chapter;
}

async function create(bookId, d, ctx) {
  const book = await bookOrThrow(bookId);
  const chapter = await sequelize.transaction(t => createInTx(book, d, ctx, t));
  await audit.log(ctx, 'chapter.create', 'chapter', chapter.id, null, { book_id: bookId, number: d.number });
  if (d.publish) return publish(chapter.id, ctx);
  return get(chapter.id);
}
async function bulkCreate(bookId, items, ctx) {
  const book = await bookOrThrow(bookId);
  const ids = await sequelize.transaction(async t => { const out = []; for (const d of items) out.push((await createInTx(book, d, ctx, t)).id); return out; });
  await audit.log(ctx, 'chapter.bulk_create', 'book', bookId, null, { count: items.length });
  if (items.some(i => i.publish)) { for (let i = 0; i < ids.length; i += 1) if (items[i].publish) await publish(ids[i], ctx, { silent: true }); }
  return Chapter.findAll({ where: { id: ids }, order: [['sort_order', 'ASC']] });
}

async function list(bookId, query) {
  const p = parsePagination(query, { defaultLimit: 50, maxLimit: 500 });
  const where = { book_id: bookId };
  if (query.status) where.status = query.status;
  if (query.access_type) where.access_type = query.access_type;
  if (query.q) where[Op.or] = [{ title: { [Op.like]: `%${query.q}%` } }];
  if (query.reported) where.is_reported = true;
  const res = await Chapter.findAndCountAll({ where, paranoid: !query.deleted, order: [['sort_order', 'ASC'], ['number', 'ASC']], limit: p.limit, offset: p.offset });
  if (query.deleted) res.rows = res.rows.filter(r => r.deleted_at);
  return { ...res, ...p };
}
async function get(id, { withBody = true } = {}) {
  const c = await Chapter.findByPk(id, { paranoid: false, include: withBody ? [{ model: ChapterContent, as: 'content' }, { model: ChapterImage, as: 'images', separate: true, order: [['page_number', 'ASC']] }] : [] });
  if (!c) throw ApiError.notFound('Không tìm thấy chương');
  return c;
}

async function update(id, d, ctx) {
  const ch = await Chapter.findByPk(id, { include: [{ model: ChapterContent, as: 'content' }] });
  if (!ch) throw ApiError.notFound('Không tìm thấy chương');
  validatePriceRules(d, ch);
  if (d.number !== undefined && d.number !== Number(ch.number) && (await Chapter.count({ where: { book_id: ch.book_id, number: d.number, id: { [Op.ne]: id } }, paranoid: false }))) throw ApiError.conflict(`Chương ${d.number} đã tồn tại`, 'CHAPTER_EXISTS');
  const before = ch.toJSON();
  await sequelize.transaction(async t => {
    const patch = Object.fromEntries(META.filter(k => d[k] !== undefined).map(k => [k, d[k]]));
    if (patch.access_type && patch.access_type !== 'paid') patch.price = 0;
    const contentChanged = d.content !== undefined;
    const titleChanged = d.title !== undefined && d.title !== ch.title;
    if (contentChanged || titleChanged) {
      const nextVersion = ch.version + 1;
      const body = contentChanged ? bodyOf(null, d) : undefined;
      patch.version = nextVersion; patch.updated_by = ctx.actorId;
      if (contentChanged) {
        patch.word_count = countWords(body);
        if (ch.content) await ch.content.update({ body, format: d.content_format || ch.content.format }, { transaction: t });
        else await ChapterContent.create({ chapter_id: id, body, format: d.content_format || 'html' }, { transaction: t });
      }
      await ChapterContentVersion.create({ chapter_id: id, version: nextVersion, title: d.title ?? ch.title, body: contentChanged ? body : ch.content?.body ?? null, edited_by: ctx.actorId, note: d.note || null }, { transaction: t });
    }
    await ch.update(patch, { transaction: t });
    if (ch.status === 'published') await recomputeBook(ch.book_id, t);
  });
  await audit.log(ctx, 'chapter.update', 'chapter', id, { ...before, content: undefined }, { ...d, content: d.content ? '[changed]' : undefined });
  return get(id);
}

async function remove(id, ctx) {
  const ch = await Chapter.findByPk(id);
  if (!ch) throw ApiError.notFound('Không tìm thấy chương');
  await sequelize.transaction(async t => { await ch.destroy({ transaction: t }); await recomputeBook(ch.book_id, t); });
  await audit.log(ctx, 'chapter.delete', 'chapter', id, { book_id: ch.book_id, number: ch.number }, null);
}
async function restore(id, ctx) {
  const ch = await Chapter.findByPk(id, { paranoid: false });
  if (!ch || !ch.deleted_at) throw ApiError.notFound('Không có chương đã xóa');
  await sequelize.transaction(async t => { await ch.restore({ transaction: t }); await recomputeBook(ch.book_id, t); });
  await audit.log(ctx, 'chapter.restore', 'chapter', id, null, null);
  return get(id);
}

// publishing validates the content first ("kiểm tra nội dung trước khi xuất bản")
async function precheck(ch, book) {
  const problems = [];
  const hasText = ch.content && ch.content.body && ch.content.body.trim();
  const images = ch.images ? ch.images.length : await ChapterImage.count({ where: { chapter_id: ch.id } });
  if (book.chapter_format === 'text' && !hasText) problems.push('Chương văn bản chưa có nội dung');
  if (book.chapter_format === 'image' && !images) problems.push('Chương ảnh chưa có ảnh nào');
  if (book.chapter_format === 'mixed' && !hasText && !images) problems.push('Chương chưa có nội dung hoặc ảnh');
  if (ch.access_type === 'paid' && !(Number(ch.price) > 0)) problems.push('Chương trả phí chưa có giá');
  if (ch.word_count > 0 && ch.word_count < 20 && book.chapter_format === 'text') problems.push('Nội dung quá ngắn (<20 từ)');
  return problems;
}
async function checkBeforePublish(id) {
  const ch = await get(id);
  const book = await Book.findByPk(ch.book_id);
  const problems = await precheck(ch, book);
  return { ok: problems.length === 0, problems };
}
async function publish(id, ctx, { silent = false } = {}) {
  const ch = await get(id);
  const book = await Book.findByPk(ch.book_id);
  const problems = await precheck(ch, book);
  if (problems.length) throw ApiError.badRequest('Chương chưa đủ điều kiện xuất bản', problems, 'PRECHECK_FAILED');
  const wasPublished = ch.status === 'published';
  await sequelize.transaction(async t => {
    await ch.update({ status: 'published', publish_at: null, published_at: wasPublished ? ch.published_at : new Date() }, { transaction: t });
    await recomputeBook(ch.book_id, t);
  });
  await audit.log(ctx, 'chapter.publish', 'chapter', id, null, null);
  if (!wasPublished && !silent && book.publish_status === 'published') notif.notifyFollowers(book, ch).catch(() => { });
  return get(id);
}
async function unpublish(id, ctx) {
  const ch = await Chapter.findByPk(id);
  if (!ch) throw ApiError.notFound();
  await sequelize.transaction(async t => { await ch.update({ status: 'hidden' }, { transaction: t }); await recomputeBook(ch.book_id, t); });
  await audit.log(ctx, 'chapter.unpublish', 'chapter', id, null, null);
  return get(id);
}
async function schedule(id, publishAt, ctx) {
  const ch = await get(id);
  if (publishAt <= new Date()) throw ApiError.badRequest('Thời điểm hẹn giờ phải ở tương lai');
  const book = await Book.findByPk(ch.book_id);
  const problems = await precheck(ch, book);
  if (problems.length) throw ApiError.badRequest('Chương chưa đủ điều kiện hẹn giờ', problems, 'PRECHECK_FAILED');
  await ch.update({ status: 'scheduled', publish_at: publishAt });
  await audit.log(ctx, 'chapter.schedule', 'chapter', id, null, { publish_at: publishAt });
  return ch;
}
// job: flips scheduled chapters whose time has come (each in its own transaction)
async function publishDue() {
  const due = await Chapter.findAll({ where: { status: 'scheduled', publish_at: { [Op.lte]: new Date() } }, limit: 200 });
  let n = 0;
  for (const c of due) { try { await publish(c.id, { actorId: null, requestId: 'job:scheduler' }); n += 1; } catch { await c.update({ status: 'draft' }); } }
  return n;
}
async function reorder(bookId, items, ctx) {
  const ids = items.map(i => i.id);
  if (ids.length !== (await Chapter.count({ where: { id: ids, book_id: bookId } }))) throw ApiError.badRequest('Danh sách chương không thuộc truyện này');
  await sequelize.transaction(async t => { for (const it of items) await Chapter.update({ sort_order: it.sort_order }, { where: { id: it.id }, transaction: t }); });
  await audit.log(ctx, 'chapter.reorder', 'book', bookId, null, { count: items.length });
}

// ---- images ----
async function addImages(chapterId, files, ctx) {
  const ch = await Chapter.findByPk(chapterId);
  if (!ch) { for (const f of files) await deleteImage(f.public_id); throw ApiError.notFound('Không tìm thấy chương'); }
  const rows = await sequelize.transaction(async t => {
    await Chapter.findByPk(chapterId, { transaction: t, lock: t.LOCK.UPDATE }); // serialize concurrent uploads so page numbers do not collide
    const max = (await ChapterImage.max('page_number', { where: { chapter_id: chapterId }, transaction: t })) || 0;
    await ChapterImage.bulkCreate(files.map((f, i) => ({ chapter_id: chapterId, page_number: max + i + 1, image_url: f.url, public_id: f.public_id, width: f.width, height: f.height, size_bytes: f.size })), { transaction: t });
    await recomputeImages(chapterId, t);
    // MySQL bulkCreate does not return generated ids, so read the rows back
    return ChapterImage.findAll({ where: { chapter_id: chapterId, page_number: { [Op.gt]: max } }, order: [['page_number', 'ASC']], transaction: t });
  });
  await audit.log(ctx, 'chapter.images_add', 'chapter', chapterId, null, { count: files.length });
  return rows;
}
// ids in desired order; two-phase renumbering avoids unique-key collisions
async function reorderImages(chapterId, ids, ctx) {
  const current = await ChapterImage.findAll({ where: { chapter_id: chapterId } });
  if (current.length !== ids.length || !current.every(c => ids.includes(c.id))) throw ApiError.badRequest('Danh sách ảnh phải gồm đủ tất cả ảnh của chương');
  await sequelize.transaction(async t => {
    for (const c of current) await c.update({ page_number: -c.id }, { transaction: t });
    for (let i = 0; i < ids.length; i += 1) await ChapterImage.update({ page_number: i + 1 }, { where: { id: ids[i] }, transaction: t });
  });
  await audit.log(ctx, 'chapter.images_reorder', 'chapter', chapterId, null, null);
  return ChapterImage.findAll({ where: { chapter_id: chapterId }, order: [['page_number', 'ASC']] });
}
async function removeImage(chapterId, imageId, ctx) {
  const img = await ChapterImage.findOne({ where: { id: imageId, chapter_id: chapterId } });
  if (!img) throw ApiError.notFound('Không tìm thấy ảnh');
  await sequelize.transaction(async t => {
    await img.destroy({ transaction: t });
    const rest = await ChapterImage.findAll({ where: { chapter_id: chapterId }, order: [['page_number', 'ASC']], transaction: t });
    for (const r of rest) await r.update({ page_number: -r.id }, { transaction: t });
    for (let i = 0; i < rest.length; i += 1) await rest[i].update({ page_number: i + 1 }, { transaction: t });
    await recomputeImages(chapterId, t);
  });
  await deleteImage(img.public_id);
  await audit.log(ctx, 'chapter.image_delete', 'chapter', chapterId, { image_id: imageId }, null);
}

// ---- versions ----
const versions = chapterId => ChapterContentVersion.findAll({ where: { chapter_id: chapterId }, attributes: { exclude: ['body'] }, order: [['version', 'DESC']] });
async function getVersion(chapterId, version) {
  const v = await ChapterContentVersion.findOne({ where: { chapter_id: chapterId, version } });
  if (!v) throw ApiError.notFound('Không tìm thấy phiên bản');
  return v;
}
async function restoreVersion(chapterId, version, ctx) {
  const v = await getVersion(chapterId, version);
  return update(chapterId, { title: v.title, content: v.body ?? '', note: `Khôi phục từ phiên bản ${version}` }, ctx);
}
async function preview(id) {
  const ch = await get(id);
  const book = await Book.findByPk(ch.book_id);
  return { chapter: ch, book: { id: book.id, title: book.title, content_type: book.content_type, chapter_format: book.chapter_format }, precheck: await precheck(ch, book) };
}
async function reportedChapters({ page, limit, offset }) {
  const rows = await Chapter.findAndCountAll({ where: { is_reported: true }, order: [['updated_at', 'DESC']], limit, offset });
  return rows;
}
async function lockChapter(id, hidden, ctx) {
  const ch = await Chapter.findByPk(id);
  if (!ch) throw ApiError.notFound();
  await sequelize.transaction(async t => { await ch.update({ status: hidden ? 'hidden' : 'published' }, { transaction: t }); await recomputeBook(ch.book_id, t); });
  await audit.log(ctx, hidden ? 'chapter.lock' : 'chapter.unlock', 'chapter', id, null, null);
  return ch;
}
void Report;
module.exports = {
  create, bulkCreate, list, get, update, remove, restore, publish, unpublish, schedule, publishDue, reorder, addImages, reorderImages, removeImage, versions, getVersion,
  restoreVersion, preview, checkBeforePublish, reportedChapters, lockChapter, recomputeBook
};
