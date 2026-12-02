'use strict';
// Tiny in-process TTL cache. For multi-instance deployments replace with Redis behind the same interface.
const store = new Map();
async function remember(key, ttlMs, loader) {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.value;
  const value = await loader();
  store.set(key, { value, exp: Date.now() + ttlMs });
  if (store.size > 2000) for (const [k, v] of store) if (v.exp < Date.now()) store.delete(k);
  return value;
}
const clear = prefix => { for (const k of store.keys()) if (!prefix || k.startsWith(prefix)) store.delete(k); };
const stats = () => ({ keys: store.size });
module.exports = { remember, clear, stats };
