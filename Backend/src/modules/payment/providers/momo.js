'use strict';
const env = require('../../../config/env');
const { hmac, safeEqual } = require('../../../utils/crypto');
const ApiError = require('../../../utils/ApiError');

const cfg = () => env.payment.momo;
const raw = (obj, keys) => keys.map(k => `${k}=${obj[k] ?? ''}`).join('&');
const CREATE_KEYS = ['accessKey', 'amount', 'extraData', 'ipnUrl', 'orderId', 'orderInfo', 'partnerCode', 'redirectUrl', 'requestId', 'requestType'];
const IPN_KEYS = ['accessKey', 'amount', 'extraData', 'message', 'orderId', 'orderInfo', 'orderType', 'partnerCode', 'payType', 'requestId', 'responseTime', 'resultCode', 'transId'];

module.exports = {
  name: 'momo',
  isConfigured: () => Boolean(cfg().partnerCode && cfg().accessKey && cfg().secretKey),
  async createCheckout(payment) {
    const c = cfg();
    if (!c.partnerCode || !c.accessKey || !c.secretKey) throw ApiError.unavailable('MoMo chưa được cấu hình', 'PROVIDER_NOT_CONFIGURED');
    const body = {
      accessKey: c.accessKey, amount: String(payment.amount), extraData: '', ipnUrl: c.ipnUrl, orderId: payment.code, orderInfo: `Thanh toan ${payment.code}`,
      partnerCode: c.partnerCode, redirectUrl: c.returnUrl, requestId: `${payment.code}-${Date.now()}`, requestType: 'captureWallet'
    };
    const signature = hmac('sha256', c.secretKey, raw(body, CREATE_KEYS));
    const res = await fetch(c.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, lang: 'vi', signature }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.resultCode !== 0 || !data.payUrl) throw new ApiError(502, 'PROVIDER_ERROR', `MoMo từ chối yêu cầu: ${data.message || res.status}`);
    return { pay_url: data.payUrl };
  },
  parse(req) {
    const b = req.body || {};
    const c = cfg();
    const expected = c.secretKey ? hmac('sha256', c.secretKey, raw({ ...b, accessKey: c.accessKey }, IPN_KEYS)) : '';
    const valid = Boolean(expected && b.signature && safeEqual(expected, String(b.signature)));
    return {
      valid, code: b.orderId, amount: Number(b.amount), success: Number(b.resultCode) === 0, providerTxnId: b.transId ? String(b.transId) : null,
      eventId: `${b.transId || b.orderId}:${b.resultCode}`, payload: JSON.stringify({ ...b, signature: undefined }), failureReason: Number(b.resultCode) !== 0 ? `momo:${b.resultCode}` : null,
    };
  },
  // MoMo wants HTTP 204 once the IPN is handled
  reply: kind => ({ status: ['ok', 'duplicate', 'already'].includes(kind) ? 204 : kind === 'invalid' ? 400 : 200, body: undefined }),
  CREATE_KEYS, IPN_KEYS, raw,
};
