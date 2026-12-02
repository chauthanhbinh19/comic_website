const { planTransition, finalPrice, resumeExpiry } = require('../../src/modules/membership/membership.rules');

const DAY = 86400000;
const now = new Date('2026-01-01T00:00:00Z');
const monthly = { id: 1, tier_level: 1, price: 30000, duration_days: 30 };
const premium = { id: 2, tier_level: 2, price: 90000, duration_days: 30 };
const mk = (plan, daysLeft) => ({ plan, started_at: new Date(now.getTime() - (30 - daysLeft) * DAY), expires_at: new Date(now.getTime() + daysLeft * DAY) });

describe('membership transitions', () => {
  it('first purchase starts now', () => {
    const t = planTransition({ current: null, plan: monthly, now });
    expect(t.action).toBe('subscribe');
    expect(t.expires_at.getTime()).toBe(now.getTime() + 30 * DAY);
  });
  it('renewing the same plan extends from the current expiry', () => {
    const t = planTransition({ current: mk(monthly, 10), plan: monthly, now });
    expect(t.action).toBe('renew');
    expect(t.expires_at.getTime()).toBe(now.getTime() + 40 * DAY);
  });
  it('renewing an already-expired row starts from now', () => {
    const t = planTransition({ current: mk(monthly, -5), plan: monthly, now });
    expect(t.expires_at.getTime()).toBe(now.getTime() + 30 * DAY);
  });
  it('upgrade credits the unused part of the old plan pro-rata', () => {
    const t = planTransition({ current: mk(monthly, 15), plan: premium, now });
    expect(t.action).toBe('upgrade');
    expect(t.credit).toBe(15000);
  });
  it('credit never exceeds old plan price', () => {
    const t = planTransition({ current: mk(monthly, 999), plan: premium, now });
    expect(t.credit).toBe(30000);
  });
  it('downgrade is blocked while a higher plan is active', () => {
    expect(planTransition({ current: mk(premium, 20), plan: monthly, now }).action).toBe('downgrade_blocked');
  });
});
describe('pricing', () => {
  it('subtracts discount and credit, never below zero', () => {
    expect(finalPrice({ price: 90000, discount: 10000, credit: 15000 })).toBe(65000);
    expect(finalPrice({ price: 1000, discount: 5000, credit: 5000 })).toBe(0);
  });
  it('pause/resume pushes expiry by the paused time', () => {
    const exp = new Date('2026-02-01T00:00:00Z');
    expect(resumeExpiry(exp, new Date('2026-01-10T00:00:00Z'), new Date('2026-01-13T00:00:00Z')).getTime()).toBe(exp.getTime() + 3 * DAY);
  });
});
