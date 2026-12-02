'use strict';
// Pure business rules for membership (unit-tested, no DB access).
const { DAY, addDays } = require('../../utils/dates');

/**
 * Decide what happens when `plan` is bought while `current` (UserMembership + plan) may be active.
 *  - no active membership        -> subscribe: starts now, lasts plan.duration_days
 *  - same plan                   -> renew: extends from current expiry
 *  - higher / equal tier, other plan -> upgrade: starts now, remaining value of old plan is credited (pro-rata)
 *  - lower tier                  -> blocked until current membership expires (downgrade policy)
 */
function planTransition({ current, plan, now = new Date() }) {
  if (!current) return { action: 'subscribe', starts_at: now, expires_at: addDays(now, plan.duration_days), credit: 0 };
  const cp = current.plan;
  if (cp.id === plan.id) {
    const base = current.expires_at > now ? current.expires_at : now;
    return { action: 'renew', starts_at: current.started_at, expires_at: addDays(base, plan.duration_days), credit: 0 };
  }
  if (plan.tier_level < cp.tier_level) return { action: 'downgrade_blocked', credit: 0 };
  const remainingMs = Math.max(0, new Date(current.expires_at).getTime() - now.getTime());
  const totalMs = cp.duration_days * DAY;
  const credit = cp.price > 0 ? Math.min(Number(cp.price), Math.floor((Number(cp.price) * remainingMs) / totalMs)) : 0;
  return { action: 'upgrade', starts_at: now, expires_at: addDays(now, plan.duration_days), credit };
}

const finalPrice = ({ price, discount = 0, credit = 0 }) => Math.max(0, Number(price) - discount - credit);

// resume after pause: push expiry forward by the paused duration
const resumeExpiry = (expiresAt, pausedAt, now = new Date()) => new Date(new Date(expiresAt).getTime() + Math.max(0, now.getTime() - new Date(pausedAt).getTime()));

module.exports = { planTransition, finalPrice, resumeExpiry };
