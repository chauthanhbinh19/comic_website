'use strict';
const { uuid } = require('../utils/crypto');

// Adds req.id and req.ctx (used by services for audit logging) and basic security headers.
module.exports = function requestContext(req, res, next) {
  req.id = req.headers['x-request-id'] || uuid();
  res.setHeader('X-Request-Id', req.id);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  res.removeHeader('X-Powered-By');
  req.ctx = {
    requestId: req.id,
    ip: req.ip,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 255),
    actorId: null,
  };
  next();
};
