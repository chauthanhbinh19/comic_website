// Boots the real Express app WITHOUT touching the database: routing, auth gates, validation and OpenAPI generation.
const http = require('http');
const app = require('../../src/app');

let server; let base;
beforeAll(done => { server = http.createServer(app).listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api/v1`; done(); }); });
afterAll(done => server.close(done));
const call = async (method, path, body, headers = {}) => {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json().catch(() => null) };
};

describe('public surface', () => {
  it('health is up', async () => { const r = await call('GET', '/health'); expect(r.status).toBe(200); expect(r.body.success).toBe(true); });
  it('unknown routes return a structured 404', async () => { const r = await call('GET', '/nope'); expect(r.status).toBe(404); expect(r.body.error.code).toBe('ROUTE_NOT_FOUND'); });
  it('responses carry a request id', async () => { const res = await fetch(`${base}/health`); expect(res.headers.get('x-request-id')).toBeTruthy(); expect(res.headers.get('x-powered-by')).toBeNull(); });
});
describe('authentication gates', () => {
  it('/me requires a token', async () => { const r = await call('GET', '/me'); expect(r.status).toBe(401); });
  it('/admin/* requires a token', async () => { expect((await call('GET', '/admin/books')).status).toBe(401); expect((await call('GET', '/admin/users')).status).toBe(401); });
  it('rejects malformed and forged tokens', async () => {
    expect((await call('GET', '/me', null, { Authorization: 'Bearer abc' })).status).toBe(401);
    const forged = require('jsonwebtoken').sign({ sub: 1, tv: 0 }, 'wrong-secret');
    expect((await call('GET', '/me', null, { Authorization: `Bearer ${forged}` })).status).toBe(401);
  });
  it('payment/unlock endpoints are protected', async () => {
    expect((await call('POST', '/payments/topup', { amount: 50000, provider: 'vnpay' })).status).toBe(401);
    expect((await call('POST', '/chapters/1/unlock')).status).toBe(401);
  });
});
describe('input validation (before any DB access)', () => {
  it('register validates email and password strength', async () => {
    const r = await call('POST', '/auth/register', { email: 'bad', password: '123' });
    expect(r.status).toBe(422);
    expect(r.body.error.details.map(d => d.field).sort()).toEqual(['email', 'password']);
  });
  it('login requires identifier and password', async () => { expect((await call('POST', '/auth/login', {})).status).toBe(422); });
  it('malformed JSON is a 400, not a crash', async () => {
    const res = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
    expect(res.status).toBe(400);
  });
  it('search rejects invalid enum filters', async () => { expect((await call('GET', '/search?sort=hack')).status).toBe(422); });
});
describe('OpenAPI', () => {
  it('is generated from registered routes and lists permissions', async () => {
    const res = await fetch(`${base.replace('/api/v1', '')}/api/v1/docs.json`);
    const spec = await res.json();
    expect(spec.openapi).toBe('3.0.3');
    expect(Object.keys(spec.paths).length).toBeGreaterThan(100);
    expect(spec.paths['/admin/books'].post.description).toContain('book.create');
    expect(spec.paths['/me/library'].get.security[0].bearerAuth).toEqual([]);
    expect(spec.paths['/webhooks/vnpay']).toBeTruthy();
  });
});
