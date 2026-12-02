const { evaluateChapterAccess } = require('../../src/modules/reader/access.policy');

const book = { is_exclusive: false };
const ch = (o = {}) => ({ access_type: 'free', price: 0, required_tier: 0, ...o });
const none = { active: false };
const member = (o = {}) => ({ active: true, tier_level: 1, can_read_exclusive: false, can_read_paid: false, free_unlocks_remaining: 0, unlock_discount_percent: 0, ...o });

describe('chapter access policy', () => {
  it('free chapters are open to everyone', () => expect(evaluateChapterAccess({ book, chapter: ch(), entitlements: none }).allowed).toBe(true));
  it('paid chapter is locked and quotes the price', () => {
    const r = evaluateChapterAccess({ book, chapter: ch({ access_type: 'paid', price: 1000 }), entitlements: none });
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('payment_required');
    expect(r.unlock.final_price).toBe(1000);
  });
  it('member discount applies to the unlock price', () => {
    const r = evaluateChapterAccess({ book, chapter: ch({ access_type: 'paid', price: 1000 }), entitlements: member({ unlock_discount_percent: 20, free_unlocks_remaining: 2 }) });
    expect(r.unlock.final_price).toBe(800);
    expect(r.unlock.free_unlock_available).toBe(true);
  });
  it('purchased chapters are readable', () => expect(evaluateChapterAccess({ book, chapter: ch({ access_type: 'paid', price: 1 }), entitlements: none, purchased: true }).reason).toBe('purchased'));
  it('membership plan with can_read_paid opens paid chapters', () => expect(evaluateChapterAccess({ book, chapter: ch({ access_type: 'paid', price: 5 }), entitlements: member({ can_read_paid: true }) }).allowed).toBe(true));
  it('membership chapters need a high enough tier', () => {
    const c = ch({ access_type: 'membership', required_tier: 2 });
    expect(evaluateChapterAccess({ book, chapter: c, entitlements: member({ tier_level: 1 }) }).allowed).toBe(false);
    expect(evaluateChapterAccess({ book, chapter: c, entitlements: member({ tier_level: 2 }) }).allowed).toBe(true);
    expect(evaluateChapterAccess({ book, chapter: c, entitlements: none }).reason).toBe('membership_required');
  });
  it('exclusive books need can_read_exclusive except free preview chapters', () => {
    const ex = { is_exclusive: true };
    expect(evaluateChapterAccess({ book: ex, chapter: ch(), entitlements: none }).allowed).toBe(true);
    expect(evaluateChapterAccess({ book: ex, chapter: ch({ access_type: 'paid', price: 1 }), entitlements: member() }).allowed).toBe(false);
    expect(evaluateChapterAccess({ book: ex, chapter: ch({ access_type: 'paid', price: 1 }), entitlements: member({ can_read_exclusive: true }) }).allowed).toBe(true);
  });
  it('staff bypass', () => expect(evaluateChapterAccess({ book, chapter: ch({ access_type: 'paid', price: 1 }), entitlements: none, isStaff: true }).allowed).toBe(true));
});
