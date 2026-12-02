'use strict';
const { Chapter, Book, ChapterPurchase, UserMembership, sequelize } = require('../../models');
const ApiError = require('../../utils/ApiError');
const wallet = require('../../services/wallet.service');
const audit = require('../../services/audit.service');
const membership = require('../membership/membership.service');
const { evaluateChapterAccess } = require('./access.policy');
const { SubscriptionHistory } = require('../../models');

/**
 * Unlock a paid chapter with wallet balance (or a free membership unlock).
 * The wallet row is locked first, so two simultaneous requests for the same user serialize;
 * UNIQUE(user_id, chapter_id) is the final guard against double purchase.
 */
async function unlockChapter(userId, chapterId, { use_free_unlock = false } = {}, ctx = {}) {
  const result = await sequelize.transaction(async t => {
    await wallet.lockWallet(userId, t);
    const chapter = await Chapter.findOne({ where: { id: chapterId, status: 'published' }, transaction: t });
    if (!chapter) throw ApiError.notFound('Chương không tồn tại');
    const book = await Book.findOne({ where: { id: chapter.book_id, publish_status: 'published', is_hidden: false }, transaction: t });
    if (!book) throw ApiError.notFound('Truyện không tồn tại');

    const existing = await ChapterPurchase.findOne({ where: { user_id: userId, chapter_id: chapterId, status: 'active' }, transaction: t });
    if (existing) return { purchase: existing, already_owned: true, charged: 0 };
    if (chapter.access_type !== 'paid') throw ApiError.badRequest('Chương này không cần mở khóa', undefined, 'NOT_UNLOCKABLE');

    const ent = await membership.entitlements(userId);
    const access = evaluateChapterAccess({ book, chapter, entitlements: ent, purchased: false });
    if (access.allowed && access.reason === 'membership') return { already_owned: true, via: 'membership', charged: 0 };
    if (book.is_exclusive) throw ApiError.forbidden('Truyện độc quyền dành cho thành viên', 'MEMBERSHIP_REQUIRED');
    const { unlock } = access;

    if (use_free_unlock) {
      if (!ent.active) throw ApiError.forbidden('Cần membership để dùng lượt mở khóa miễn phí', 'MEMBERSHIP_REQUIRED');
      const m = await UserMembership.findOne({ where: { id: ent.membership.id }, transaction: t, lock: t.LOCK.UPDATE });
      if (m.free_unlocks_remaining <= 0) throw ApiError.conflict('Đã hết lượt mở khóa miễn phí', 'NO_FREE_UNLOCKS');
      await m.update({ free_unlocks_remaining: m.free_unlocks_remaining - 1 }, { transaction: t });
      const purchase = await ChapterPurchase.create({ user_id: userId, chapter_id: chapter.id, book_id: book.id, price_paid: 0, source: 'membership_unlock' }, { transaction: t });
      return { purchase, charged: 0, free_unlock: true };
    }
    const price = unlock.final_price;
    let entries = [];
    if (price > 0) entries = await wallet.spend({ userId, amount: price, refType: 'chapter', refId: chapter.id, description: `Mở khóa chương ${chapter.number} - ${book.title}` }, t);
    const purchase = await ChapterPurchase.create({
      user_id: userId, chapter_id: chapter.id, book_id: book.id, price_paid: price, source: 'wallet',
      wallet_transaction_id: entries[0] ? entries[0].id : null
    }, { transaction: t });
    return { purchase, charged: price };
  });
  if (!result.already_owned) await audit.log({ ...ctx, actorId: userId }, 'chapter.unlock', 'chapter', chapterId, null, { charged: result.charged }, { actorType: 'user' });
  return result;
}
void SubscriptionHistory;
module.exports = { unlockChapter };
