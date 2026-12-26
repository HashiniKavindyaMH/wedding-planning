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
  app = createApp({ dataDir: dir, adminEmail: 'admin@example.com', adminPassword: 'adminpass123', quiet: true });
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
  const c = client(); let last;
  for (let i = 0; i < 10; i++) last = await c('POST', '/api/auth/login', { email: 'ratelimit@example.com', password: 'wrong-wrong' });
  assert.equal(last.status, 429);
});
