'use strict';
const ok = (res, data = null, meta, status = 200) => {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
};
const created = (res, data) => ok(res, data, undefined, 201);
const paged = (res, { rows, count }, page, limit) =>
  ok(res, rows, { page, limit, total: count, total_pages: Math.max(1, Math.ceil(count / limit)) });
const noContent = res => res.status(204).end();
module.exports = { ok, created, paged, noContent };
