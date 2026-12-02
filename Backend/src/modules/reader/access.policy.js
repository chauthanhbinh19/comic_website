'use strict';
// Pure chapter access rules (unit-tested). Staff bypass is decided by the caller (isStaff).
function evaluateChapterAccess({ book, chapter, entitlements, purchased = false, isStaff = false }) {
  const e = entitlements || { active: false };
  const price = Number(chapter.price || 0);
  const discount = e.active ? e.unlock_discount_percent || 0 : 0;
  const unlock = {
    price, discount_percent: discount, final_price: price - Math.floor((price * discount) / 100),
    free_unlock_available: Boolean(e.active && e.free_unlocks_remaining > 0),
  };
  if (isStaff) return { allowed: true, reason: 'staff' };
  if (chapter.access_type === 'free') return { allowed: true, reason: 'free' };
  if (purchased) return { allowed: true, reason: 'purchased' };

  if (book.is_exclusive) {
    if (e.active && e.can_read_exclusive) return { allowed: true, reason: 'membership' };
    return { allowed: false, reason: 'membership_required', required_tier: Math.max(1, chapter.required_tier || 1) };
  }
  if (chapter.access_type === 'membership') {
    const need = chapter.required_tier || 0;
    if (e.active && e.tier_level >= need) return { allowed: true, reason: 'membership' };
    return { allowed: false, reason: 'membership_required', required_tier: Math.max(1, need) };
  }
  // paid chapter
  if (e.active && e.can_read_paid) return { allowed: true, reason: 'membership' };
  return { allowed: false, reason: 'payment_required', unlock };
}
module.exports = { evaluateChapterAccess };
