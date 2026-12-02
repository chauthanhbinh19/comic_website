// Financial integrity tests against a REAL MySQL test database.
//   1) create DB `${DB_NAME}_test`  2) NODE_ENV=test npx sequelize-cli db:migrate  3) RUN_DB_TESTS=true npx jest test/integration/finance.db.test.js
const run = process.env.RUN_DB_TESTS === 'true' ? describe : describe.skip;
process.env.VNPAY_TMN_CODE = 'TMN'; process.env.VNPAY_HASH_SECRET = 'secret';

run('wallet / payment / purchase integrity (MySQL)', () => {
  let db; let wallet; let payments; let unlock; let membership; let vnpay; let user; let book; let chapter;
  const uniq = () => `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

  beforeAll(async () => {
    db = require('../../src/models'); wallet = require('../../src/services/wallet.service'); payments = require('../../src/modules/payment/payment.service');
    unlock = require('../../src/modules/reader/unlock.service'); membership = require('../../src/modules/membership/membership.service'); vnpay = require('../../src/modules/payment/providers/vnpay');
    await db.sequelize.authenticate();
    const [role] = await db.Role.findOrCreate({ where: { name: 'reader' }, defaults: { display_name: 'Reader', scope: 'reader', level: 0, is_system: true } });
    user = await db.User.create({ email: `u${uniq()}@t.io`, role_id: role.id, status: 'active', display_name: 'T' });
    book = await db.Book.create({ title: 'B', slug: `b-${uniq()}`, publish_status: 'published', cover_url: 'x', description: 'd' });
    chapter = await db.Chapter.create({ book_id: book.id, number: 1, access_type: 'paid', price: 1000, status: 'published', sort_order: 10 });
  });
  afterAll(async () => { await db.sequelize.close(); });
  const credit = (amount, key) => db.sequelize.transaction(t => wallet.applyEntry({ userId: user.id, type: 'gift', amount, idempotencyKey: key }, t));
  const balance = async () => Number((await db.Wallet.findOne({ where: { user_id: user.id } })).balance);

  it('never lets two concurrent debits overdraw the wallet', async () => {
    await credit(100, `seed-${uniq()}`);
    const start = await balance();
    const results = await Promise.allSettled([1, 2].map(() => db.sequelize.transaction(t => wallet.applyEntry({ userId: user.id, type: 'spend', amount: -(start - 10), idempotencyKey: `s-${uniq()}` }, t))));
    expect(results.filter(r => r.status === 'fulfilled').length).toBe(1);
    expect(await balance()).toBeGreaterThan(-1);
  });
  it('same idempotency key credits once', async () => {
    const before = await balance(); const key = `idem-${uniq()}`;
    await credit(500, key); await credit(500, key);
    expect(await balance()).toBe(before + 500);
  });
  it('ledger balance_before/after chain is consistent', async () => {
    const rows = await db.WalletTransaction.findAll({ where: { user_id: user.id }, order: [['id', 'ASC']] });
    for (let i = 1; i < rows.length; i += 1) if (rows[i].balance_type === 'main' && rows[i - 1].balance_type === 'main') expect(Number(rows[i].balance_before)).toBe(Number(rows[i - 1].balance_after));
  });
  it('concurrent unlocks of the same chapter charge exactly once', async () => {
    await credit(5000, `fund-${uniq()}`);
    const before = await balance();
    await Promise.allSettled([1, 2, 3].map(() => unlock.unlockChapter(user.id, chapter.id, {}, {})));
    expect(await db.ChapterPurchase.count({ where: { user_id: user.id, chapter_id: chapter.id } })).toBe(1);
    expect(await balance()).toBe(before - 1000);
  });
  it('a duplicated, signed gateway callback credits the wallet once; a wrong amount credits nothing', async () => {
    const p = await db.PaymentTransaction.create({ code: `PAY${uniq()}`, user_id: user.id, purpose: 'topup', provider: 'vnpay', amount: 20000, status: 'pending', expires_at: new Date(Date.now() + 600000), description: 't' });
    const params = { vnp_TxnRef: p.code, vnp_Amount: String(20000 * 100), vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_TransactionNo: `T${uniq()}` };
    const signed = { ...params, vnp_SecureHash: vnpay.sign(params, 'secret') };
    const before = await balance();
    const bad = { ...params, vnp_Amount: '100' };
    await payments.handleCallback('vnpay', { query: { ...bad, vnp_SecureHash: vnpay.sign(bad, 'secret') } });
    expect(await balance()).toBe(before);
    await Promise.all([payments.handleCallback('vnpay', { query: signed }), payments.handleCallback('vnpay', { query: signed })]);
    expect(await balance()).toBe(before + 20000);
    expect((await db.PaymentTransaction.findByPk(p.id)).status).toBe('succeeded');
  });
  it('unsigned callbacks never change anything', async () => {
    const p = await db.PaymentTransaction.create({ code: `PAY${uniq()}`, user_id: user.id, purpose: 'topup', provider: 'vnpay', amount: 10000, status: 'pending', expires_at: new Date(Date.now() + 600000), description: 't' });
    const before = await balance();
    const r = await payments.handleCallback('vnpay', { query: { vnp_TxnRef: p.code, vnp_Amount: '1000000', vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_SecureHash: 'deadbeef' } });
    expect(r.body.RspCode).toBe('97');
    expect(await balance()).toBe(before);
    expect((await db.PaymentTransaction.findByPk(p.id)).status).toBe('pending');
  });
  it('buying a membership with the wallet activates it and rejects a second parallel purchase of a lower tier', async () => {
    const plan = await db.MembershipPlan.create({ name: 'P', slug: `p-${uniq()}`, price: 1000, duration_days: 30, tier_level: 2, can_read_paid: true });
    await credit(3000, `fund-${uniq()}`);
    await membership.subscribeWithWallet(user.id, { plan_id: plan.id }, {});
    const ent = await membership.entitlements(user.id);
    expect(ent.active).toBe(true);
    const low = await db.MembershipPlan.create({ name: 'L', slug: `l-${uniq()}`, price: 500, duration_days: 30, tier_level: 1 });
    await expect(membership.subscribeWithWallet(user.id, { plan_id: low.id }, {})).rejects.toBeTruthy();
  });
});
