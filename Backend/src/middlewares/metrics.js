'use strict';
// In-memory API metrics + error ring buffer (for /admin/system/metrics). Use a real APM/log shipper in production.
const state = { started: Date.now(), total: 0, byClass: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 }, totalMs: 0, slow: [], errors: [] };
const push = (arr, item, max = 50) => { arr.unshift(item); if (arr.length > max) arr.pop(); };

function metrics(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    state.total += 1; state.totalMs += ms;
    state.byClass[`${Math.floor(res.statusCode / 100)}xx`] = (state.byClass[`${Math.floor(res.statusCode / 100)}xx`] || 0) + 1;
    const route = req.route ? `${req.baseUrl}${req.route.path}` : req.path;
    const entry = { at: new Date().toISOString(), method: req.method, route, status: res.statusCode, ms: Math.round(ms), request_id: req.id };
    if (ms > 1000) push(state.slow, entry);
    if (res.statusCode >= 500) push(state.errors, entry);
  });
  next();
}
const snapshot = () => ({ uptime_seconds: Math.round((Date.now() - state.started) / 1000), total_requests: state.total, by_status_class: state.byClass,
  avg_ms: state.total ? Math.round(state.totalMs / state.total) : 0, slow_requests: state.slow, recent_errors: state.errors });
module.exports = { metrics, snapshot };
