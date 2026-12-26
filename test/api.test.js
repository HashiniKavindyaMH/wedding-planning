'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
let app, base, dir;

test.before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vivaha-'));
  app = createApp({ dataDir: dir, adminEmail: 'admin@example.com', adminPassword: 'adminpass123', quiet: true, paymentMode: 'demo', noLimits: true });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + app.server.address().port;
});
test.after(() => { app.server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

function client() {
  let cookie = '';
  return async function call(method, url, body, extra = {}) {
    const headers = Object.assign({ 'X-Requested-With': 'vivaha' }, extra);
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const sc = res.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch (e) { /* not json */ }
    return { status: res.status, json, text, headers: res.headers };
  };
}
const listing = (o = {}) => Object.assign({ c: 'photo', n: 'Test Photos Co', d: 'Colombo', s: 'Weddings', p: 90000, about: '<script>alert(1)</script>', samples: 'A\nB', how: 'Meet\nBook', phones: ['077 123 4567', '011 222 3333'], wa: '94771234567', social: { fb: 'facebook.com/test', ig: '' }, photos: [{ data: PNG, caption: 'First' }] }, o);

test('seeded samples are public and cannot be reviewed', async () => {
  const c = client(); const r = await c('GET', '/api/vendors');
  assert.equal(r.status, 200); assert.ok(r.json.vendors.length >= 40); assert.ok(r.json.vendors.every((v) => v.sample));
  const u = client(); await u('POST', '/api/auth/register', { email: 'rev0@example.com', name: 'Rev Zero', password: 'password123', role: 'couple' });
  const rr = await u('POST', '/api/vendors/s1/reviews', { rating: 5, text: 'Lovely place' });
  assert.equal(rr.status, 400);
});

test('security headers and csrf guard', async () => {
  const c = client(); const r = await c('GET', '/');
  assert.equal(r.status, 200); assert.match(r.headers.get('content-security-policy'), /script-src 'self'/); assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const raw = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(raw.status, 403);
  const cross = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'vivaha', Origin: 'https://evil.example' }, body: '{}' });
  assert.equal(cross.status, 403);
  assert.equal((await c('GET', '/../server.js')).status, 404);
  assert.equal((await c('GET', '/uploads/..%2f..%2fvivaha.db')).status, 404);
});

test('registration, login, wrong password and validation', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/auth/register', { email: 'bad', name: 'X Y', password: 'password123', role: 'vendor' })).status, 400);
  assert.equal((await c('POST', '/api/auth/register', { email: 'a@example.com', name: 'Ann', password: 'short', role: 'vendor' })).status, 400);
  assert.equal((await c('POST', '/api/auth/register', { email: 'a@example.com', name: 'Ann', password: 'password123', role: 'admin' })).status, 400);
  assert.equal((await c('POST', '/api/auth/register', { email: 'a@example.com', name: 'Ann', password: 'password123', role: 'vendor' })).status, 201);
  assert.equal((await c('GET', '/api/me')).json.user.role, 'vendor');
  assert.equal((await client()('POST', '/api/auth/register', { email: 'A@example.com', name: 'Ann', password: 'password123', role: 'vendor' })).status, 409);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'a@example.com', password: 'nope-nope' })).status, 401);
  const l = client(); assert.equal((await l('POST', '/api/auth/login', { email: 'a@example.com', password: 'password123' })).status, 200);
  await l('POST', '/api/auth/logout', {}); assert.equal((await l('GET', '/api/me')).json.user, null);
});

test('vendor listing lifecycle: pending, admin approval, photos, reviews', async () => {
  const v = client(); await v('POST', '/api/auth/register', { email: 'vendor1@example.com', name: 'Vendor One', password: 'password123', role: 'vendor' });
  assert.equal((await client()('PUT', '/api/my/vendor', listing())).status, 401);
  assert.equal((await v('PUT', '/api/my/vendor', listing({ phones: [] }))).status, 400);
  assert.equal((await v('PUT', '/api/my/vendor', listing({ phones: ['abc'] }))).status, 400);
  assert.equal((await v('PUT', '/api/my/vendor', listing({ social: { fb: 'javascript:alert(1)' } }))).status, 400);
  assert.equal((await v('PUT', '/api/my/vendor', listing({ photos: [{ data: 'data:image/png;base64,AAAAAAAAAAAAAAAA' }] }))).status, 400);
  assert.equal((await v('PUT', '/api/my/vendor', listing({ photos: [{ data: 'data:image/svg+xml;base64,PHN2Zy8+' }] }))).status, 400);
  const saved = await v('PUT', '/api/my/vendor', listing());
  assert.equal(saved.status, 200); assert.equal(saved.json.vendor.status, 'pending'); assert.equal(saved.json.vendor.photos.length, 1);
  const id = saved.json.vendor.id;

  const pub = client();
  assert.ok(!(await pub('GET', '/api/vendors')).json.vendors.some((x) => x.id === id));
  assert.equal((await pub('GET', '/api/vendors/' + id)).status, 404);
  assert.equal((await v('GET', '/api/vendors/' + id)).status, 200);

  const couple = client(); await couple('POST', '/api/auth/register', { email: 'couple1@example.com', name: 'Nimali', password: 'password123', role: 'couple' });
  assert.equal((await couple('GET', '/api/admin/overview')).status, 403);
  assert.equal((await couple('POST', '/api/vendors/' + id + '/reviews', { rating: 5, text: 'Great' })).status, 404);

  const admin = client(); assert.equal((await admin('POST', '/api/auth/login', { email: 'admin@example.com', password: 'adminpass123' })).status, 200);
  const ov = await admin('GET', '/api/admin/overview'); assert.equal(ov.json.vendors.find((x) => x.id === id).status, 'pending');
  assert.equal((await admin('POST', '/api/admin/vendors/' + id + '/status', { status: 'approved' })).status, 200);

  // approved but not paid: still hidden from couples
  assert.ok(!(await pub('GET', '/api/vendors')).json.vendors.some((x) => x.id === id));
  assert.equal((await pub('GET', '/api/vendors/' + id)).status, 404);
  assert.equal((await couple('POST', '/api/vendors/' + id + '/reviews', { rating: 4, text: 'Too early' })).status, 404);
  assert.equal((await v('GET', '/api/vendors/' + id)).json.live, false);
  const co = (await v('POST', '/api/my/subscription/checkout', {})).json; assert.equal(co.mode, 'demo');
  assert.equal((await couple('POST', '/api/my/subscription/demo-pay', { orderId: co.orderId })).status, 403);
  assert.equal((await v('POST', '/api/my/subscription/demo-pay', { orderId: co.orderId })).status, 200);
  const twice = (await v('POST', '/api/my/subscription/demo-pay', { orderId: co.orderId })).json; assert.equal(twice.daysLeft, 365);
  assert.equal((await v('GET', '/api/vendors/' + id)).json.live, true);

  const list = (await pub('GET', '/api/vendors')).json.vendors.find((x) => x.id === id);
  assert.ok(list && list.cover && list.cover.startsWith('/uploads/'));
  const photo = await pub('GET', list.cover); assert.equal(photo.status, 200); assert.equal(photo.headers.get('content-type'), 'image/png');
  const det = (await pub('GET', '/api/vendors/' + id)).json; assert.deepEqual(det.phones, ['077 123 4567', '011 222 3333']); assert.equal(det.about, '<script>alert(1)</script>');

  assert.equal((await pub('POST', '/api/vendors/' + id + '/reviews', { rating: 5, text: 'Great' })).status, 401);
  assert.equal((await v('POST', '/api/vendors/' + id + '/reviews', { rating: 5, text: 'Own business' })).status, 400);
  assert.equal((await couple('POST', '/api/vendors/' + id + '/reviews', { rating: 9, text: 'Great work' })).status, 400);
  assert.equal((await couple('POST', '/api/vendors/' + id + '/reviews', { rating: 4, text: 'Great work' })).status, 201);
  const again = await couple('POST', '/api/vendors/' + id + '/reviews', { rating: 5, text: 'Even better on reflection' }); assert.equal(again.json.updated, true);
  const after = (await pub('GET', '/api/vendors/' + id)).json; assert.equal(after.reviews, 1); assert.equal(after.rating, 5); assert.equal(after.reviewList[0].n, 'Nimali');

  // edit keeps approval, replaces photos
  const keep = after.photos[0].id;
  const edit = await v('PUT', '/api/my/vendor', listing({ n: 'Renamed Co', photos: [{ id: keep, caption: 'Kept' }, { data: PNG, caption: 'Second' }] }));
  assert.equal(edit.json.vendor.status, 'approved'); assert.equal(edit.json.vendor.photos.length, 2); assert.equal(edit.json.vendor.photos[0].caption, 'Kept');
  assert.equal((await v('PUT', '/api/my/vendor', listing({ photos: [{ id: 'p_someoneelses' }] }))).status, 400);
  const files = fs.readdirSync(path.join(dir, 'uploads')).length;
  const trimmed = await v('PUT', '/api/my/vendor', listing({ photos: [{ id: keep }] })); assert.equal(trimmed.json.vendor.photos.length, 1);
  await new Promise((r) => setTimeout(r, 100)); assert.equal(fs.readdirSync(path.join(dir, 'uploads')).length, files - 1);

  // moderation
  const rid = (await admin('GET', '/api/admin/overview')).json.reviews[0].id;
  assert.equal((await admin('DELETE', '/api/admin/reviews/' + rid)).status, 200);
  assert.equal((await pub('GET', '/api/vendors/' + id)).json.reviews, 0);
  assert.equal((await admin('POST', '/api/admin/vendors/' + id + '/status', { status: 'rejected' })).status, 200);
  assert.equal((await pub('GET', '/api/vendors/' + id)).status, 404);
  assert.equal((await v('DELETE', '/api/my/vendor')).status, 200);
  assert.equal((await v('GET', '/api/my/vendor')).json.vendor, null);
  assert.equal(fs.readdirSync(path.join(dir, 'uploads')).length, 0);
});

test('login is rate limited', async () => {
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vivaha-rl-'));
  const a2 = createApp({ dataDir: d2, quiet: true, seed: false, paymentMode: 'demo' });
  await new Promise((r) => a2.server.listen(0, '127.0.0.1', r));
  const b2 = 'http://127.0.0.1:' + a2.server.address().port;
  const c = async (method, url, body) => { const res = await fetch(b2 + url, { method, headers: { 'X-Requested-With': 'vivaha', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: res.status }; };
  let last;
  for (let i = 0; i < 10; i++) last = await c('POST', '/api/auth/login', { email: 'ratelimit@example.com', password: 'wrong-wrong' });
  assert.equal(last.status, 429);
  a2.server.close(); fs.rmSync(d2, { recursive: true, force: true });
});

async function mkVendor(email, name) {
  const v = client(); await v('POST', '/api/auth/register', { email, name, password: 'password123', role: 'vendor' });
  const id = (await v('PUT', '/api/my/vendor', listing({ n: name + ' Studio', photos: [] }))).json.vendor.id;
  const admin = client(); await admin('POST', '/api/auth/login', { email: 'admin@example.com', password: 'adminpass123' });
  await admin('POST', '/api/admin/vendors/' + id + '/status', { status: 'approved' });
  return { v, id, admin };
}

test('expiry hides a listing, renewal stacks, admin can add or end days', async () => {
  const { v, id, admin } = await mkVendor('exp@example.com', 'Expiry');
  const pub = client();
  assert.equal((await v('GET', '/api/my/subscription')).json.active, false);
  assert.equal((await admin('POST', '/api/admin/vendors/' + id + '/subscription', { days: 400000 })).status, 400);
  assert.equal((await admin('POST', '/api/admin/vendors/' + id + '/subscription', { days: 10 })).json.daysLeft, 10);
  assert.ok((await pub('GET', '/api/vendors')).json.vendors.some((x) => x.id === id));
  const co = (await v('POST', '/api/my/subscription/checkout', {})).json; await v('POST', '/api/my/subscription/demo-pay', { orderId: co.orderId });
  assert.equal((await v('GET', '/api/my/subscription')).json.daysLeft, 375);
  assert.equal((await admin('POST', '/api/admin/vendors/' + id + '/subscription', { days: 0 })).json.active, false);
  assert.ok(!(await pub('GET', '/api/vendors')).json.vendors.some((x) => x.id === id));
  // owner can still edit while expired, and it stays hidden
  assert.equal((await v('PUT', '/api/my/vendor', listing({ n: 'Edited While Expired', photos: [] }))).status, 200);
  assert.equal((await pub('GET', '/api/vendors/' + id)).status, 404);
  const ov = (await admin('GET', '/api/admin/overview')).json; assert.ok(ov.payments.length >= 2); assert.equal(ov.mode, 'demo');
});

test('special offers: locked, claim, redeem once, removal', async () => {
  const { v, id, admin } = await mkVendor('offer@example.com', 'Offers');
  await admin('POST', '/api/admin/vendors/' + id + '/subscription', { days: 365 });
  assert.equal((await v('PUT', '/api/my/vendor', listing({ n: 'Offers Studio', photos: [], offerTitle: '10% off', offerText: 'Show code', offerUntil: '2000-01-01' }))).status, 400);
  assert.equal((await v('PUT', '/api/my/vendor', listing({ n: 'Offers Studio', photos: [], offerTitle: '10% off', offerText: 'Show code', offerUntil: '2999-12-31' }))).status, 200);
  const pub = client(); const card = (await pub('GET', '/api/vendors')).json.vendors.find((x) => x.id === id);
  assert.equal(card.offer.title, '10% off'); assert.equal(card.offer.text, undefined);
  const anon = (await pub('GET', '/api/vendors/' + id)).json.offer; assert.equal(anon.locked, true); assert.equal(anon.text, null);
  assert.equal((await pub('POST', '/api/vendors/' + id + '/offer/claim', {})).status, 401);
  assert.equal((await v('POST', '/api/vendors/' + id + '/offer/claim', {})).status, 403);
  const c = client(); await c('POST', '/api/auth/register', { email: 'offc@example.com', name: 'Offer Couple', password: 'password123', role: 'couple' });
  assert.equal((await c('GET', '/api/vendors/' + id)).json.offer.text, 'Show code');
  const claim = (await c('POST', '/api/vendors/' + id + '/offer/claim', {})).json; assert.match(claim.code, /^VIV-[A-Z2-9]{6}$/);
  assert.equal((await c('POST', '/api/vendors/' + id + '/offer/claim', {})).json.code, claim.code);
  assert.equal((await c('GET', '/api/vendors/' + id)).json.offer.claim.code, claim.code);
  assert.equal((await c('GET', '/api/my/claims')).json.claims[0].vendor, 'Offers Studio');
  assert.equal((await v('GET', '/api/my/vendor')).json.vendor.claims.length, 1);
  assert.equal((await v('POST', '/api/my/offer/redeem', { code: 'VIV-NOPE00' })).status, 404);
  const other = await mkVendor('offer2@example.com', 'Other');
  assert.equal((await other.v('POST', '/api/my/offer/redeem', { code: claim.code })).status, 404);
  assert.equal((await v('POST', '/api/my/offer/redeem', { code: claim.code.toLowerCase() })).status, 200);
  assert.equal((await v('POST', '/api/my/offer/redeem', { code: claim.code })).status, 400);
  assert.equal((await c('POST', '/api/vendors/s1/offer/claim', {})).status, 404);
  await v('PUT', '/api/my/vendor', listing({ n: 'Offers Studio', photos: [] }));
  assert.equal((await pub('GET', '/api/vendors')).json.vendors.find((x) => x.id === id).offer, null);
  assert.equal((await c('POST', '/api/vendors/' + id + '/offer/claim', {})).status, 404);
});

test('PayHere notify verifies signature, amount and repeats', async () => {
  const d3 = fs.mkdtempSync(path.join(os.tmpdir(), 'vivaha-ph-'));
  assert.throws(() => createApp({ dataDir: d3, quiet: true, seed: false, paymentMode: 'payhere' }), /PAYHERE/);
  fs.rmSync(d3, { recursive: true, force: true });
  process.env.PAYHERE_MERCHANT_ID = '1200000'; process.env.PAYHERE_MERCHANT_SECRET = 'sekret'; process.env.PUBLIC_URL = 'https://vivaha.example';
  const d4 = fs.mkdtempSync(path.join(os.tmpdir(), 'vivaha-ph2-'));
  const a4 = createApp({ dataDir: d4, quiet: true, seed: false, paymentMode: 'payhere', noLimits: true });
  delete process.env.PAYHERE_MERCHANT_ID; delete process.env.PAYHERE_MERCHANT_SECRET; delete process.env.PUBLIC_URL;
  await new Promise((r) => a4.server.listen(0, '127.0.0.1', r));
  const b4 = 'http://127.0.0.1:' + a4.server.address().port;
  const md5 = (x) => require('node:crypto').createHash('md5').update(x).digest('hex');
  const jar = { c: '' };
  const call = async (method, url, body) => { const res = await fetch(b4 + url, { method, headers: { 'X-Requested-With': 'vivaha', 'Content-Type': 'application/json', Cookie: jar.c }, body: body && JSON.stringify(body) }); const sc = res.headers.get('set-cookie'); if (sc) jar.c = sc.split(';')[0]; return { status: res.status, json: await res.json().catch(() => null), headers: res.headers }; };
  await call('POST', '/api/auth/register', { email: 'ph@example.com', name: 'Pay Here', password: 'password123', role: 'vendor' });
  const co = (await call('POST', '/api/my/subscription/checkout', {})).json;
  assert.equal(co.mode, 'payhere'); assert.equal(co.fields.amount, '50.00');
  assert.equal(co.fields.hash, md5('1200000' + co.orderId + '50.00' + 'USD' + md5('sekret').toUpperCase()).toUpperCase());
  assert.equal((await call('POST', '/api/my/subscription/demo-pay', { orderId: co.orderId })).status, 403);
  const csp = (await fetch(b4 + '/')).headers.get('content-security-policy'); assert.match(csp, /www\.payhere\.lk/);
  const notify = async (o) => { const f = Object.assign({ merchant_id: '1200000', order_id: co.orderId, payhere_amount: '50.00', payhere_currency: 'USD', status_code: '2', payment_id: 'P1' }, o);
    if (!f.md5sig) f.md5sig = md5(f.merchant_id + f.order_id + f.payhere_amount + f.payhere_currency + f.status_code + md5('sekret').toUpperCase()).toUpperCase();
    return (await fetch(b4 + '/api/payments/payhere/notify', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(f) })).status; };
  assert.equal(await notify({ md5sig: 'FORGED' }), 400);
  const days = async () => (await call('GET', '/api/my/subscription')).json.daysLeft;
  assert.equal(await days(), 0);
  assert.equal(await notify({ payhere_amount: '1.00', md5sig: md5('1200000' + co.orderId + '1.00' + 'USD' + '2' + md5('sekret').toUpperCase()).toUpperCase() }), 400);
  assert.equal(await days(), 0);
  assert.equal(await notify({ order_id: 'VIVUNKNOWN', md5sig: md5('1200000VIVUNKNOWN50.00USD2' + md5('sekret').toUpperCase()).toUpperCase() }), 404);
  assert.equal(await notify({ status_code: '0', md5sig: md5('1200000' + co.orderId + '50.00USD0' + md5('sekret').toUpperCase()).toUpperCase() }), 200);
  assert.equal(await days(), 0);
  assert.equal(await notify({}), 200); assert.equal(await days(), 365);
  assert.equal(await notify({}), 200); assert.equal(await days(), 365);
  a4.server.close(); fs.rmSync(d4, { recursive: true, force: true });
});

test('config endpoint', async () => {
  const r = await client()('GET', '/api/config'); assert.deepEqual(r.json.fee, { amount: '50.00', currency: 'USD', days: 365 }); assert.equal(r.json.mode, 'demo');
});

test('password reset link: admin creates it, it works once, admins are excluded', async () => {
  const u = client(), admin = client();
  await u('POST', '/api/auth/register', { email: 'forgot@example.com', name: 'For Got', password: 'oldpassword1', role: 'couple' });
  assert.equal((await u('POST', '/api/admin/password-reset', { email: 'forgot@example.com' })).status, 403);
  await admin('POST', '/api/auth/login', { email: 'admin@example.com', password: 'adminpass123' });
  assert.equal((await admin('POST', '/api/admin/password-reset', { email: 'admin@example.com' })).status, 400);
  assert.equal((await admin('POST', '/api/admin/password-reset', { email: 'nobody@example.com' })).status, 404);
  const made = await admin('POST', '/api/admin/password-reset', { email: 'Forgot@example.com' });
  assert.equal(made.status, 200);
  const fresh = client();
  assert.equal((await fresh('POST', '/api/auth/reset', { token: made.json.token, password: 'short' })).status, 400);
  assert.equal((await fresh('POST', '/api/auth/reset', { token: made.json.token, password: 'newpassword1' })).status, 200);
  assert.equal((await u('GET', '/api/me')).json.user, null);
  assert.equal((await client()('POST', '/api/auth/reset', { token: made.json.token, password: 'another12345' })).status, 400);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'forgot@example.com', password: 'oldpassword1' })).status, 401);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'forgot@example.com', password: 'newpassword1' })).status, 200);
});
