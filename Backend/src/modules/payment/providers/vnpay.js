'use strict';
const env = require('../../../config/env');
const { hmac, safeEqual } = require('../../../utils/crypto');
const ApiError = require('../../../utils/ApiError');

const cfg = () => env.payment.vnpay;
const enc = v => encodeURIComponent(v).replace(/%20/g, '+');
const signData = params => Object.keys(params).sort().map(k => `${k}=${enc(params[k])}`).join('&');
const sign = (params, secret) => hmac('sha512', secret, signData(params));
// VNPay expects yyyyMMddHHmmss in GMT+7
const fmt = d => new Date(d.getTime() + 7 * 3600e3).toISOString().replace(/[-:T]/g, '').slice(0, 14);

module.exports = {
  name: 'vnpay',
  isConfigured: () => Boolean(cfg().tmnCode && cfg().hashSecret),
  async createCheckout(payment, ctx) {
    const c = cfg();
    if (!c.tmnCode || !c.hashSecret) throw ApiError.unavailable('VNPay chưa được cấu hình', 'PROVIDER_NOT_CONFIGURED');
    const params = {
      vnp_Version: '2.1.0', vnp_Command: 'pay', vnp_TmnCode: c.tmnCode, vnp_Amount: String(Number(payment.amount) * 100), vnp_CreateDate: fmt(new Date()),
      vnp_CurrCode: 'VND', vnp_IpAddr: ctx.ip || '127.0.0.1', vnp_Locale: 'vn', vnp_OrderInfo: `Thanh toan ${payment.code}`, vnp_OrderType: 'other',
      vnp_ReturnUrl: c.returnUrl, vnp_TxnRef: payment.code, vnp_ExpireDate: fmt(payment.expires_at),
    };
    const secure = sign(params, c.hashSecret);
    return { pay_url: `${c.url}?${signData(params)}&vnp_SecureHash=${secure}` };
  },
  // works for both IPN (GET query) and return URL
  parse(req) {
    const q = { ...req.query };
    const given = q.vnp_SecureHash;
    delete q.vnp_SecureHash; delete q.vnp_SecureHashType;
    const c = cfg();
    const valid = Boolean(c.hashSecret && given && safeEqual(sign(q, c.hashSecret).toLowerCase(), String(given).toLowerCase()));
    return {
      valid, code: q.vnp_TxnRef, amount: Number(q.vnp_Amount) / 100, success: q.vnp_ResponseCode === '00' && q.vnp_TransactionStatus === '00',
      providerTxnId: q.vnp_TransactionNo || null, eventId: q.vnp_TransactionNo ? `${q.vnp_TransactionNo}:${q.vnp_ResponseCode}` : `${q.vnp_TxnRef}:${q.vnp_ResponseCode}`,
      payload: JSON.stringify(q), failureReason: q.vnp_ResponseCode !== '00' ? `vnpay:${q.vnp_ResponseCode}` : null,
    };
  },
  reply: kind => ({
    status: 200, body: ({
      ok: { RspCode: '00', Message: 'Confirm Success' }, duplicate: { RspCode: '02', Message: 'Order already confirmed' }, already: { RspCode: '02', Message: 'Order already confirmed' },
      not_found: { RspCode: '01', Message: 'Order not found' }, bad_amount: { RspCode: '04', Message: 'Invalid amount' }, invalid: { RspCode: '97', Message: 'Invalid signature' }, error: { RspCode: '99', Message: 'Unknown error' }
    })[kind]
  }),
  sign, signData,
};
