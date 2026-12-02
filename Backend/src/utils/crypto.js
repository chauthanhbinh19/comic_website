'use strict';
const crypto = require('crypto');
const sha256 = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const randomToken = (bytes = 48) => crypto.randomBytes(bytes).toString('base64url');
const hmac = (algo, secret, data) => crypto.createHmac(algo, secret).update(data, 'utf8').digest('hex');
function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
const uuid = () => crypto.randomUUID();
module.exports = { sha256, randomToken, hmac, safeEqual, uuid };
