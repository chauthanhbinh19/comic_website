process.env.VNPAY_TMN_CODE = 'TMN123';
process.env.VNPAY_HASH_SECRET = 'vnpay-secret';
process.env.MOMO_PARTNER_CODE = 'MOMO';
process.env.MOMO_ACCESS_KEY = 'ak';
process.env.MOMO_SECRET_KEY = 'momo-secret';
const vnpay = require('../../src/modules/payment/providers/vnpay');
const momo = require('../../src/modules/payment/providers/momo');
const { hmac } = require('../../src/utils/crypto');

const signedVnp = (over = {}) => {
  const p = { vnp_TxnRef: 'PAY1', vnp_Amount: '5000000', vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_TransactionNo: '777', vnp_OrderInfo: 'Thanh toan PAY1', ...over };
  return { ...p, vnp_SecureHash: vnpay.sign(p, 'vnpay-secret') };
};
describe('VNPay callback verification', () => {
  it('accepts a correctly signed success callback and converts the amount', () => {
    const r = vnpay.parse({ query: signedVnp() });
    expect(r.valid).toBe(true);
    expect(r.success).toBe(true);
    expect(r.amount).toBe(50000);
    expect(r.code).toBe('PAY1');
  });
  it('rejects a tampered amount', () => {
    const q = signedVnp();
    q.vnp_Amount = '100';
    expect(vnpay.parse({ query: q }).valid).toBe(false);
  });
  it('rejects a missing or forged signature', () => {
    const q = signedVnp(); delete q.vnp_SecureHash;
    expect(vnpay.parse({ query: q }).valid).toBe(false);
    expect(vnpay.parse({ query: { ...signedVnp(), vnp_SecureHash: 'a'.repeat(128) } }).valid).toBe(false);
  });
  it('a failed gateway status is valid but not successful', () => {
    const r = vnpay.parse({ query: signedVnp({ vnp_ResponseCode: '24', vnp_TransactionStatus: '02' }) });
    expect(r.valid).toBe(true);
    expect(r.success).toBe(false);
  });
});
describe('MoMo IPN verification', () => {
  const body = { orderId: 'PAY1', amount: 50000, resultCode: 0, transId: 99, message: 'ok', orderInfo: 'x', orderType: 'momo_wallet', partnerCode: 'MOMO', payType: 'qr', requestId: 'r', responseTime: 1, extraData: '' };
  const sign = b => hmac('sha256', 'momo-secret', momo.raw({ ...b, accessKey: 'ak' }, momo.IPN_KEYS));
  it('verifies a signed IPN', () => {
    const r = momo.parse({ body: { ...body, signature: sign(body) } });
    expect(r.valid).toBe(true);
    expect(r.success).toBe(true);
  });
  it('rejects a forged IPN', () => expect(momo.parse({ body: { ...body, amount: 1, signature: sign(body) } }).valid).toBe(false));
});
