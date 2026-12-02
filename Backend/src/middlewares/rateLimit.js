'use strict';
// Fixed-window in-memory limiter. For multiple instances swap `store` for a Redis-backed implementation.
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function rateLimit({ windowMs = 60_000, max = 100, keyFn, message } = {}) {
  const hits = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }, windowMs);
  timer.unref();

  return (req, res, next) => {
    if (env.isTest) return next();
    const key = keyFn ? keyFn(req) : req.ip;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) { entry = { count: 0, reset: now + windowMs }; hits.set(key, entry); }
    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - entry.count));
    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.reset - now) / 1000));
      throw ApiError.tooMany(message);
    }
    next();
  };
}
module.exports = { rateLimit };
