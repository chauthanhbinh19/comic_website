'use strict';
const { Op, fn, col } = require('sequelize');
const { Book, Chapter, Rating, Comment, CommentLike, BannedKeyword, Report, User, UserViolation, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { parsePagination } = require('../../utils/pagination');
const notif = require('../../services/notification.service');
const cache = require('../../utils/cache');

// ---------- spam / banned keyword filter ----------
async function bannedKeywords() { return cache.remember('banned-keywords', 60_000, async () => (await BannedKeyword.findAll({ where: { is_active: true } })).map(k => ({ k: k.keyword.toLowerCase(), action: k.action }))); }
async function screen(text) {
  const lower = text.toLowerCase();
  let status = 'visible'; let out = text;
  for (const { k, action } of await bannedKeywords()) {
    if (!lower.includes(k)) continue;
    if (action === 'block') throw ApiError.badRequest('Nội dung chứa từ ngữ không được phép', undefined, 'BANNED_CONTENT');
    if (action === 'flag') status = 'pending';
    if (action === 'mask') out = out.replace(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => '*'.repeat(m.length));
  }
  if ((text.match(/https?:\/\//gi) || []).length >= 3 || /(.)\1{15,}/.test(text)) status = 'pending'; // link spam / repeated chars
  return { content: out, status };
}
async function assertCanPost(userId) {
  const mute = await UserViolation.findOne({ where: { user_id: userId, type: 'mute', [Op.or]: [{ expires_at: null }, { expires_at: { [Op.gt]: new Date() } }] } });
  if (mute) throw ApiError.forbidden('Bạn đang bị cấm bình luận', 'MUTED');
  const recent = await Comment.count({ where: { user_id: userId, created_at: { [Op.gt]: new Date(Date.now() - 60_000) } } });
  if (recent >= 5) throw ApiError.tooMany('Bạn bình luận quá nhanh', 'COMMENT_RATE_LIMIT');
}

// ---------- ratings ----------
async function recomputeRating(bookId, t) {
  const r = await Rating.findOne({ where: { book_id: bookId, status: 'visible' }, attributes: [[fn('AVG', col('score')), 'avg'], [fn('COUNT', col('id')), 'n']], raw: true, transaction: t });
  await Book.update({ rating_avg: Number(r.avg || 0).toFixed(2), rating_count: Number(r.n) }, { where: { id: bookId }, transaction: t });
}
async function rate(userId, bookId, { score, review }) {
  const book = await Book.findOne({ where: { id: bookId, publish_status: 'published' }, attributes: ['id'] });
  if (!book) throw ApiError.notFound('Truyện không tồn tại');
  let status = 'visible'; let text = review || null;
  if (review) ({ content: text, status } = await screen(review));
  return sequelize.transaction(async t => {
    const existing = await Rating.findOne({ where: { user_id: userId, book_id: bookId }, paranoid: false, transaction: t, lock: t.LOCK.UPDATE });
    let row;
    if (existing) { if (existing.deleted_at) await existing.restore({ transaction: t }); row = await existing.update({ score, review: text, status }, { transaction: t }); } else row = await Rating.create({ user_id: userId, book_id: bookId, score, review: text, status }, { transaction: t });
    await recomputeRating(bookId, t);
    return row;
  });
}
async function removeRating(userId, bookId) {
  await sequelize.transaction(async t => {
    const r = await Rating.findOne({ where: { user_id: userId, book_id: bookId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!r) throw ApiError.notFound();
    await r.destroy({ transaction: t });
    await recomputeRating(bookId, t);
  });
}
async function listRatings(bookId, query) {
  const p = parsePagination(query);
  const res = await Rating.findAndCountAll({ where: { book_id: bookId, status: 'visible' }, include: [{ model: User, as: 'user', attributes: ['id', 'display_name', 'avatar_url'] }], order: [['id', 'DESC']], limit: p.limit, offset: p.offset });
  const dist = await Rating.findAll({ where: { book_id: bookId, status: 'visible' }, attributes: ['score', [fn('COUNT', col('id')), 'n']], group: ['score'], raw: true });
  return { ...res, ...p, distribution: Object.fromEntries(dist.map(d => [d.score, Number(d.n)])) };
}

// ---------- comments ----------
const userInc = { model: User, as: 'user', attributes: ['id', 'display_name', 'avatar_url'] };
async function resolveTarget({ book_id, chapter_id }) {
  if (chapter_id) {
    const ch = await Chapter.findOne({ where: { id: chapter_id, status: 'published' }, attributes: ['id', 'book_id'] });
    if (!ch) throw ApiError.notFound('Chương không tồn tại');
    return { book_id: ch.book_id, chapter_id: ch.id };
  }
  const b = await Book.findOne({ where: { id: book_id, publish_status: 'published' }, attributes: ['id'] });
  if (!b) throw ApiError.notFound('Truyện không tồn tại');
  return { book_id: b.id, chapter_id: null };
}
async function addComment(user, d) {
  await assertCanPost(user.id);
  const target = await resolveTarget(d);
  const { content, status } = await screen(d.content);
  let parent = null;
  if (d.parent_id) {
    parent = await Comment.findByPk(d.parent_id);
    if (!parent || parent.book_id !== target.book_id || parent.status === 'deleted') throw ApiError.badRequest('Bình luận gốc không hợp lệ');
    if (parent.parent_id) parent = await Comment.findByPk(parent.parent_id); // flatten to 2 levels
  }
  const row = await sequelize.transaction(async t => {
    const c = await Comment.create({ user_id: user.id, ...target, parent_id: parent ? parent.id : null, content, status }, { transaction: t });
    if (parent) await Comment.increment({ reply_count: 1 }, { where: { id: parent.id }, transaction: t });
    return c;
  });
  if (parent && parent.user_id !== user.id && status === 'visible') notif.notify(parent.user_id, { type: 'reply', title: `${user.display_name || 'Ai đó'} đã trả lời bình luận của bạn`, body: content.slice(0, 120), link_url: `/comments/${row.id}` }).catch(() => { });
  return Comment.findByPk(row.id, { include: [userInc] });
}
async function listComments({ book_id, chapter_id }, query, userId) {
  const p = parsePagination(query);
  const where = { status: 'visible', parent_id: null, ...(chapter_id ? { chapter_id } : { book_id, chapter_id: null }) };
  if (query.chapter_scope === 'all' && !chapter_id) delete where.chapter_id;
  const order = query.sort === 'likes' ? [['like_count', 'DESC'], ['id', 'DESC']] : query.sort === 'oldest' ? [['id', 'ASC']] : [['id', 'DESC']];
  const res = await Comment.findAndCountAll({ where, include: [userInc], order, limit: p.limit, offset: p.offset });
  const ids = res.rows.map(r => r.id);
  const replies = ids.length ? await Comment.findAll({ where: { parent_id: ids, status: 'visible' }, include: [userInc], order: [['id', 'ASC']] }) : [];
  const liked = userId && (ids.length || replies.length) ? new Set((await CommentLike.findAll({ where: { user_id: userId, comment_id: [...ids, ...replies.map(r => r.id)] }, attributes: ['comment_id'] })).map(l => l.comment_id)) : new Set();
  const byParent = replies.reduce((m, r) => { (m[r.parent_id] ||= []).push({ ...r.toJSON(), liked: liked.has(r.id) }); return m; }, {});
  return { ...res, ...p, rows: res.rows.map(r => ({ ...r.toJSON(), liked: liked.has(r.id), replies: byParent[r.id] || [] })) };
}
async function editComment(userId, id, content) {
  const c = await Comment.findOne({ where: { id, user_id: userId, status: { [Op.in]: ['visible', 'pending'] } } });
  if (!c) throw ApiError.notFound();
  if (Date.now() - new Date(c.created_at).getTime() > 24 * 3600_000) throw ApiError.forbidden('Chỉ sửa bình luận trong 24 giờ', 'EDIT_WINDOW_CLOSED');
  const s = await screen(content);
  return c.update({ content: s.content, status: s.status, edited_at: new Date() });
}
async function deleteComment(userId, id) {
  await sequelize.transaction(async t => {
    const c = await Comment.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!c) throw ApiError.notFound();
    if (c.parent_id) await Comment.increment({ reply_count: -1 }, { where: { id: c.parent_id, reply_count: { [Op.gt]: 0 } }, transaction: t });
    await c.destroy({ transaction: t });
  });
}
async function toggleLike(userId, commentId) {
  return sequelize.transaction(async t => {
    const c = await Comment.findOne({ where: { id: commentId, status: 'visible' }, transaction: t, lock: t.LOCK.UPDATE });
    if (!c) throw ApiError.notFound();
    const existing = await CommentLike.findOne({ where: { comment_id: commentId, user_id: userId }, transaction: t });
    if (existing) { await existing.destroy({ transaction: t }); await c.update({ like_count: Math.max(0, c.like_count - 1) }, { transaction: t }); return { liked: false, like_count: c.like_count }; }
    await CommentLike.create({ comment_id: commentId, user_id: userId }, { transaction: t });
    await c.update({ like_count: c.like_count + 1 }, { transaction: t });
    return { liked: true, like_count: c.like_count };
  });
}

// ---------- reports ----------
const TARGET = { book: Book, chapter: Chapter, comment: Comment, user: User, copyright: Book };
async function report(userId, { target_type, target_id, reason, detail }) {
  const Model = TARGET[target_type];
  if (!(await Model.count({ where: { id: target_id } }))) throw ApiError.notFound('Đối tượng báo cáo không tồn tại');
  const open = await Report.count({ where: { reporter_id: userId, target_type, target_id, status: { [Op.in]: ['open', 'reviewing'] } } });
  if (open) throw ApiError.conflict('Bạn đã báo cáo nội dung này, vui lòng chờ xử lý', 'ALREADY_REPORTED');
  if ((await Report.count({ where: { reporter_id: userId, created_at: { [Op.gt]: new Date(Date.now() - 3600_000) } } })) >= 20) throw ApiError.tooMany('Báo cáo quá nhiều');
  const row = await Report.create({ reporter_id: userId, target_type, target_id, reason, detail: detail || null });
  if (target_type === 'chapter') await Chapter.update({ is_reported: true }, { where: { id: target_id } });
  return row;
}
const myReports = async (userId, query) => { const p = parsePagination(query); return { ...(await Report.findAndCountAll({ where: { reporter_id: userId }, order: [['id', 'DESC']], limit: p.limit, offset: p.offset })), ...p }; };
const myComments = async (userId, query) => {
  const p = parsePagination(query);
  const res = await Comment.findAndCountAll({ where: { user_id: userId }, include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'slug'] }, { model: Chapter, as: 'chapter', attributes: ['id', 'number'] }], order: [['id', 'DESC']], limit: p.limit, offset: p.offset });
  return { ...res, ...p };
};
const myRatings = async (userId, query) => {
  const p = parsePagination(query);
  const res = await Rating.findAndCountAll({ where: { user_id: userId }, include: [{ model: Book, as: 'book', attributes: ['id', 'title', 'slug', 'cover_url'] }], order: [['id', 'DESC']], limit: p.limit, offset: p.offset });
  return { ...res, ...p };
};
module.exports = { myComments, myRatings, screen, rate, removeRating, listRatings, addComment, listComments, editComment, deleteComment, toggleLike, report, myReports, recomputeRating };
