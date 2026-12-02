'use strict';
const env = require('../config/env');

const SENSITIVE = /pass(word)?|secret|token|authorization|cookie|api[_-]?key|signature|hash|card/i;
function redact(v, depth = 0) {
  if (v === null || typeof v !== 'object' || depth > 4) return v;
  if (Array.isArray(v)) return v.map(x => redact(x, depth + 1));
  const out = {};
  for (const [k, val] of Object.entries(v)) out[k] = SENSITIVE.test(k) ? '[REDACTED]' : redact(val, depth + 1);
  return out;
}
const levels = { error: 0, warn: 1, info: 2, debug: 3 };
const current = levels[process.env.LOG_LEVEL || (env.isProd ? 'info' : 'debug')];

function write(level, msg, meta) {
  if (env.isTest || levels[level] > current) return;
  const entry = { time: new Date().toISOString(), level, msg, ...(meta ? { meta: redact(meta) } : {}) };
  const line = env.isProd ? JSON.stringify(entry) : `[${entry.time}] ${level.toUpperCase()} ${msg}${meta ? ' ' + JSON.stringify(entry.meta) : ''}`;
  (level === 'error' ? console.error : console.log)(line);
}
module.exports = {
  error: (m, x) => write('error', m, x),
  warn: (m, x) => write('warn', m, x),
  info: (m, x) => write('info', m, x),
  debug: (m, x) => write('debug', m, x),
  redact,
};
