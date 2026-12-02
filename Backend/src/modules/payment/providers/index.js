'use strict';
const ApiError = require('../../../utils/ApiError');
const vnpay = require('./vnpay');
const momo = require('./momo');

const REGISTRY = { vnpay, momo };
// zalopay / stripe are declared in the DB enum for future use but have no adapter yet.
function get(name) {
  const p = REGISTRY[name];
  if (!p) throw new ApiError(501, 'PROVIDER_NOT_IMPLEMENTED', `Cổng thanh toán "${name}" chưa được hỗ trợ`);
  return p;
}
const available = () => Object.values(REGISTRY).filter(p => p.isConfigured()).map(p => p.name);
module.exports = { get, available, names: Object.keys(REGISTRY) };
