'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { openDb } = require('./db');

const CATEGORIES = ['hotel', 'planner', 'decor', 'west', 'trad', 'ceremony', 'cake', 'cards', 'photo', 'music', 'catering', 'beauty', 'cars', 'extras', 'shop'];
const DISTRICTS = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Galle', 'Matara', 'Jaffna', 'Negombo', 'Nuwara Eliya', 'Kurunegala', 'Anuradhapura', 'Batticaloa', 'Ratnapura', 'Badulla', 'Bentota', 'Hambantota', 'Trincomalee'];
const SOCIAL_KEYS = ['fb', 'ig', 'tt', 'yt', 'web'];
const MAX_PHOTOS = 8, MAX_PHOTO_BYTES = 600 * 1024, MAX_BODY = 6 * 1024 * 1024;
const SESSION_MS = 30 * 24 * 3600 * 1000;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (m) => new HttpError(400, m);

// ---------- validation helpers ----------
const str = (v, min, max, label) => {
  if (typeof v !== 'string') throw bad(label + ' is required.');
  const t = v.trim();
  if (t.length < min) throw bad(label + (min > 1 ? ' is too short.' : ' is required.'));
  if (t.length > max) throw bad(label + ' is too long.');
  return t;
};
const optStr = (v, max, label) => (v == null || v === '' ? '' : str(v, 0, max, label));
function safeUrl(u) {
  u = String(u || '').trim(); if (!u) return '';
  if (u.length > 200) throw bad('A link is too long.');
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); if ((x.protocol === 'http:' || x.protocol === 'https:') && x.hostname.includes('.')) return x.href; } catch (e) { /* fall through */ }
  throw bad('One of your social media links is not a valid web address.');
}
const normEmail = (e) => str(e, 3, 120, 'Email').toLowerCase();
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// ---------- passwords and sessions ----------
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
function checkPassword(pw, stored) {
  const [s, h] = String(stored).split(':'); if (!s || !h) return false;
  const a = crypto.scryptSync(pw, Buffer.from(s, 'hex'), 64), b = Buffer.from(h, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');

function imageFromDataUri(uri) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(uri || ''));
  if (!m) throw bad('Photos must be JPEG, PNG or WebP images.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length < 12 || buf.length > MAX_PHOTO_BYTES) throw bad('A photo is too large. Each photo must be under 600 KB.');
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const isWebp = buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP';
  const ext = isJpg ? 'jpg' : isPng ? 'png' : isWebp ? 'webp' : null;
  if (!ext) throw bad('A file was not a real image.');
  return { buf, ext };
}

function createApp(opts = {}) {
  const dataDir = path.resolve(opts.dataDir || process.env.DATA_DIR || path.join(__dirname, 'data'));
  const publicDir = path.join(__dirname, 'public');
  const secureCookie = (opts.cookieSecure != null ? opts.cookieSecure : process.env.COOKIE_SECURE === '1');
  const trustProxy = opts.trustProxy != null ? opts.trustProxy : process.env.TRUST_PROXY === '1';
  const db = openDb(dataDir);
  const uploads = path.join(dataDir, 'uploads');
  const now = () => Date.now();

  // ----- rate limiting (in memory, per process) -----
  const hits = new Map();
  function limit(key, max, windowMs) {
    const t = now(), rec = hits.get(key);
    if (!rec || rec.reset < t) { hits.set(key, { n: 1, reset: t + windowMs }); return; }
    if (++rec.n > max) throw new HttpError(429, 'Too many attempts. Please wait a minute and try again.');
  }
  setInterval(() => { const t = now(); for (const [k, v] of hits) if (v.reset < t) hits.delete(k); db.prepare('DELETE FROM sessions WHERE expires < ?').run(t); }, 600000).unref();

  const ipOf = (req) => (trustProxy && req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress) || 'x';

  // ----- seed + admin -----
  function ensureAdmin() {
    const email = (process.env.ADMIN_EMAIL || opts.adminEmail || '').toLowerCase(), pw = process.env.ADMIN_PASSWORD || opts.adminPassword || '';
    if (!email || pw.length < 8) { if (!opts.quiet) console.warn('No ADMIN_EMAIL / ADMIN_PASSWORD (8+ characters) set: there is no admin account, so new listings cannot be approved.'); return; }
    const row = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (row) db.prepare("UPDATE users SET pass_hash = ?, role = 'admin' WHERE id = ?").run(hashPassword(pw), row.id);
    else db.prepare("INSERT INTO users (email, name, pass_hash, role, created) VALUES (?, 'Admin', ?, 'admin', ?)").run(email, hashPassword(pw), now());
  }
  function seed() {
    if (opts.seed === false || process.env.SEED === '0') return;
    if (db.prepare('SELECT COUNT(*) c FROM vendors WHERE sample = 1').get().c) return;
    const file = path.join(__dirname, 'seed.json'); if (!fs.existsSync(file)) return;
    const items = JSON.parse(fs.readFileSync(file, 'utf8'));
    const insV = db.prepare("INSERT INTO vendors (id, sample, status, c, n, d, s, p, social, created, updated) VALUES (?, 1, 'approved', ?, ?, ?, ?, ?, ?, ?, ?)");
    const insR = db.prepare('INSERT INTO reviews (vendor_id, sample, name, rating, text, created) VALUES (?, 1, ?, ?, ?, ?)');
    db.exec('BEGIN');
    try {
      for (const v of items) {
        insV.run(v.id, v.c, v.n, v.d, v.s, v.p, JSON.stringify(v.social || {}), now(), now());
        for (const r of v.r || []) insR.run(v.id, r[0], r[1], r[2], now());
      }
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  ensureAdmin(); seed();

  // ----- request helpers -----
  function send(res, code, body, headers = {}) {
    const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
    const payload = isJson ? JSON.stringify(body) : body;
    res.writeHead(code, Object.assign({ 'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, headers));
    res.end(payload);
  }
  function readJson(req) {
    return new Promise((resolve, reject) => {
      const ct = String(req.headers['content-type'] || '');
      if (!ct.startsWith('application/json')) return reject(new HttpError(415, 'Send JSON.'));
      let size = 0; const chunks = [];
      req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(new HttpError(413, 'That upload is too large.')); req.destroy(); } else chunks.push(c); });
      req.on('end', () => { try { const t = Buffer.concat(chunks).toString('utf8'); const v = t ? JSON.parse(t) : {}; if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; resolve(v); } catch (e) { reject(bad('Invalid request.')); } });
      req.on('error', reject);
    });
  }
  function cookies(req) {
    const out = {}; String(req.headers.cookie || '').split(';').forEach((p) => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
    return out;
  }
  function userOf(req) {
    const tok = cookies(req).vsid; if (!tok) return null;
    return db.prepare('SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?').get(sha(tok), now()) || null;
  }
  const need = (u) => { if (!u) throw new HttpError(401, 'Please log in first.'); return u; };
  const needRole = (u, role) => { need(u); if (u.role !== role) throw new HttpError(403, 'You do not have access to this.'); return u; };
  function checkCsrf(req) {
    if (req.headers['x-requested-with'] !== 'vivaha') throw new HttpError(403, 'Request blocked.');
    const o = req.headers.origin;
    if (o) { let h; try { h = new URL(o).host; } catch (e) { throw new HttpError(403, 'Request blocked.'); } if (h !== req.headers.host) throw new HttpError(403, 'Request blocked.'); }
  }
  function startSession(res, userId) {
    const tok = crypto.randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)').run(sha(tok), userId, now() + SESSION_MS);
    res.setHeader('Set-Cookie', `vsid=${tok}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}${secureCookie ? '; Secure' : ''}`);
  }

  // ----- vendor shaping -----
  const parse = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };
  const photoUrl = (file) => '/uploads/' + file;
  function summary(r) {
    return { id: r.id, c: r.c, n: r.n, d: r.d, s: r.s, p: r.p, sample: !!r.sample, status: r.status, rating: r.rcount ? Math.round(r.ravg * 10) / 10 : 0, reviews: r.rcount || 0, cover: r.cover ? photoUrl(r.cover) : null, social: parse(r.social, {}) };
  }
  const LIST_SQL = `SELECT v.*, (SELECT AVG(rating) FROM reviews WHERE vendor_id = v.id) ravg, (SELECT COUNT(*) FROM reviews WHERE vendor_id = v.id) rcount,
    (SELECT file FROM photos WHERE vendor_id = v.id ORDER BY ord LIMIT 1) cover FROM vendors v`;
  function detail(id, viewer) {
    const r = db.prepare(LIST_SQL + ' WHERE v.id = ?').get(id); if (!r) return null;
    const owner = viewer && r.user_id === viewer.id, admin = viewer && viewer.role === 'admin';
    if (r.status !== 'approved' && !owner && !admin) return null;
    const out = summary(r);
    Object.assign(out, { about: r.about, samples: r.samples, how: r.how, phones: parse(r.phones, []), wa: r.wa });
    out.photos = db.prepare('SELECT id, file, caption FROM photos WHERE vendor_id = ? ORDER BY ord').all(id).map((p) => ({ id: p.id, url: photoUrl(p.file), caption: p.caption }));
    out.reviewList = db.prepare('SELECT id, name n, rating r, text t, created ts, sample FROM reviews WHERE vendor_id = ? ORDER BY sample ASC, created DESC').all(id).map((x) => ({ id: x.id, n: x.n, r: x.r, t: x.t, ts: x.ts, sample: !!x.sample }));
    return out;
  }
  function removeFiles(vendorId) {
    for (const p of db.prepare('SELECT file FROM photos WHERE vendor_id = ?').all(vendorId)) fs.rm(path.join(uploads, p.file), { force: true }, () => {});
  }

  function readVendorInput(b) {
    const c = b.c; if (!CATEGORIES.includes(c)) throw bad('Choose a category.');
    const d = str(b.d, 2, 40, 'Town or district');
    const phones = (Array.isArray(b.phones) ? b.phones : []).slice(0, 3).map((x) => String(x || '').trim()).filter(Boolean);
    if (!phones.length) throw bad('Add at least one phone number.');
    phones.forEach((p) => { if (!/^[+\d][\d\s\-()]{5,19}$/.test(p)) throw bad('Phone numbers can only contain digits, spaces, + - and brackets.'); });
    const wa = String(b.wa || '').trim(); if (wa && !/^[+\d][\d\s\-]{5,19}$/.test(wa)) throw bad('The WhatsApp number is not valid.');
    const p = Number(b.p); if (!Number.isFinite(p) || p < 0 || p > 1e9) throw bad('Enter a starting price.');
    const soc = {}; const src = b.social && typeof b.social === 'object' ? b.social : {};
    for (const k of SOCIAL_KEYS) soc[k] = safeUrl(src[k]);
    return { c, n: str(b.n, 2, 60, 'Business name'), d, s: optStr(b.s, 120, 'Summary'), p: Math.round(p), about: optStr(b.about, 900, 'About'), samples: optStr(b.samples, 900, 'Samples'), how: optStr(b.how, 900, 'How you work'), phones, wa, social: soc };
  }

  function saveVendor(user, b) {
    const v = readVendorInput(b);
    const incoming = Array.isArray(b.photos) ? b.photos : [];
    if (incoming.length > MAX_PHOTOS) throw bad('You can add up to ' + MAX_PHOTOS + ' photos.');
    const existing = db.prepare('SELECT * FROM vendors WHERE user_id = ?').get(user.id);
    const id = existing ? existing.id : 'v_' + crypto.randomBytes(6).toString('hex');
    const owned = existing ? db.prepare('SELECT id, file FROM photos WHERE vendor_id = ?').all(id) : [];
    const ownedIds = new Set(owned.map((x) => x.id));
    const plan = incoming.map((x, i) => {
      const caption = optStr(x && x.caption, 80, 'Caption');
      if (x && x.data) { const img = imageFromDataUri(x.data); return { isNew: true, img, caption, ord: i, id: 'p_' + crypto.randomBytes(8).toString('hex') }; }
      if (x && ownedIds.has(x.id)) return { isNew: false, id: x.id, caption, ord: i };
      throw bad('A photo could not be found.');
    });
    const keep = new Set(plan.filter((x) => !x.isNew).map((x) => x.id));
    const written = [];
    try {
      for (const x of plan) if (x.isNew) { x.file = x.id + '.' + x.img.ext; fs.writeFileSync(path.join(uploads, x.file), x.img.buf); written.push(x.file); }
      db.exec('BEGIN');
      const t = now();
      const status = !existing ? 'pending' : existing.status === 'rejected' ? 'pending' : existing.status;
      const cols = [v.c, v.n, v.d, v.s, v.p, v.about, v.samples, v.how, JSON.stringify(v.phones), v.wa, JSON.stringify(v.social)];
      if (existing) db.prepare('UPDATE vendors SET c=?, n=?, d=?, s=?, p=?, about=?, samples=?, how=?, phones=?, wa=?, social=?, status=?, updated=? WHERE id=?').run(...cols, status, t, id);
      else db.prepare("INSERT INTO vendors (c, n, d, s, p, about, samples, how, phones, wa, social, id, user_id, status, created, updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?)").run(...cols, id, user.id, t, t);
      for (const o of owned) if (!keep.has(o.id)) db.prepare('DELETE FROM photos WHERE id = ?').run(o.id);
      for (const x of plan) {
        if (x.isNew) db.prepare('INSERT INTO photos (id, vendor_id, file, caption, ord) VALUES (?,?,?,?,?)').run(x.id, id, x.file, x.caption, x.ord);
        else db.prepare('UPDATE photos SET caption = ?, ord = ? WHERE id = ?').run(x.caption, x.ord, x.id);
      }
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (e2) { /* no open transaction */ }
      written.forEach((f) => fs.rmSync(path.join(uploads, f), { force: true }));
      throw e;
    }
    owned.filter((o) => !keep.has(o.id)).forEach((o) => fs.rm(path.join(uploads, o.file), { force: true }, () => {}));
    return detail(id, user);
  }

  // ----- routes -----
  async function api(req, res, url) {
    const m = req.method, p = url.pathname, ip = ipOf(req);
    if (m !== 'GET' && m !== 'HEAD') checkCsrf(req);
    const user = userOf(req);
    let g;

    if (m === 'POST' && p === '/api/auth/register') {
      limit('reg:' + ip, 8, 3600000);
      const b = await readJson(req);
      const email = normEmail(b.email); if (!emailOk(email)) throw bad('Enter a valid email address.');
      const name = str(b.name, 2, 60, 'Name'); const pw = str(b.password, 8, 200, 'Password');
      if (!['couple', 'vendor'].includes(b.role)) throw bad('Choose whether you are a couple or a business.');
      if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new HttpError(409, 'An account with this email already exists. Log in instead.');
      const r = db.prepare('INSERT INTO users (email, name, pass_hash, role, created) VALUES (?,?,?,?,?)').run(email, name, hashPassword(pw), b.role, now());
      startSession(res, Number(r.lastInsertRowid));
      return send(res, 201, { user: { name, email, role: b.role } });
    }
    if (m === 'POST' && p === '/api/auth/login') {
      limit('login:' + ip, 15, 60000);
      const b = await readJson(req);
      const email = String(b.email || '').trim().toLowerCase(); limit('loginu:' + email, 8, 300000);
      const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!row || !checkPassword(String(b.password || ''), row.pass_hash)) throw new HttpError(401, 'Wrong email or password.');
      startSession(res, row.id);
      return send(res, 200, { user: { name: row.name, email: row.email, role: row.role } });
    }
    if (m === 'POST' && p === '/api/auth/logout') {
      const tok = cookies(req).vsid; if (tok) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(tok));
      return send(res, 200, { ok: true }, { 'Set-Cookie': 'vsid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
    }
    if (m === 'GET' && p === '/api/me') return send(res, 200, { user: user ? { name: user.name, email: user.email, role: user.role } : null });

    if (m === 'GET' && p === '/api/vendors') {
      const rows = db.prepare(LIST_SQL + " WHERE v.status = 'approved' ORDER BY v.sample ASC, v.created DESC LIMIT 1000").all();
      return send(res, 200, { vendors: rows.map(summary) });
    }
    if (m === 'GET' && (g = /^\/api\/vendors\/([\w-]{1,40})$/.exec(p))) {
      const d = detail(g[1], user); if (!d) throw new HttpError(404, 'Vendor not found.');
      return send(res, 200, d);
    }
    if (m === 'POST' && (g = /^\/api\/vendors\/([\w-]{1,40})\/reviews$/.exec(p))) {
      need(user); limit('rev:' + user.id, 10, 3600000);
      const v = db.prepare('SELECT id, user_id, sample, status FROM vendors WHERE id = ?').get(g[1]);
      if (!v || v.status !== 'approved') throw new HttpError(404, 'Vendor not found.');
      if (v.sample) throw bad('This is a sample listing and cannot be reviewed.');
      if (v.user_id === user.id) throw bad('You cannot review your own business.');
      const b = await readJson(req); const rating = Number(b.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw bad('Choose a rating from 1 to 5.');
      const text = str(b.text, 5, 500, 'Review');
      const old = db.prepare('SELECT id FROM reviews WHERE vendor_id = ? AND user_id = ?').get(v.id, user.id);
      if (old) db.prepare('UPDATE reviews SET rating = ?, text = ?, name = ?, created = ? WHERE id = ?').run(rating, text, user.name, now(), old.id);
      else db.prepare('INSERT INTO reviews (vendor_id, user_id, name, rating, text, created) VALUES (?,?,?,?,?,?)').run(v.id, user.id, user.name, rating, text, now());
      return send(res, old ? 200 : 201, { ok: true, updated: !!old });
    }

    if (p === '/api/my/vendor') {
      needRole(user, 'vendor');
      if (m === 'GET') { const row = db.prepare('SELECT id FROM vendors WHERE user_id = ?').get(user.id); return send(res, 200, { vendor: row ? detail(row.id, user) : null }); }
      if (m === 'PUT') { limit('save:' + user.id, 30, 3600000); const out = saveVendor(user, await readJson(req)); return send(res, 200, { vendor: out }); }
      if (m === 'DELETE') {
        const row = db.prepare('SELECT id FROM vendors WHERE user_id = ?').get(user.id);
        if (row) { removeFiles(row.id); db.prepare('DELETE FROM vendors WHERE id = ?').run(row.id); }
        return send(res, 200, { ok: true });
      }
    }

    if (p.startsWith('/api/admin/')) {
      needRole(user, 'admin');
      if (m === 'GET' && p === '/api/admin/overview') {
        const vs = db.prepare(LIST_SQL.replace('SELECT v.*,', 'SELECT v.*, (SELECT email FROM users WHERE id = v.user_id) email,') + " WHERE v.sample = 0 ORDER BY CASE v.status WHEN 'pending' THEN 0 ELSE 1 END, v.updated DESC").all();
        const rv = db.prepare('SELECT r.id, r.name, r.rating, r.text, r.created, v.n vendor FROM reviews r JOIN vendors v ON v.id = r.vendor_id WHERE r.sample = 0 ORDER BY r.created DESC LIMIT 50').all();
        return send(res, 200, { vendors: vs.map((r) => Object.assign(summary(r), { email: r.email })), reviews: rv });
      }
      if (m === 'POST' && (g = /^\/api\/admin\/vendors\/([\w-]{1,40})\/status$/.exec(p))) {
        const b = await readJson(req); if (!['pending', 'approved', 'rejected'].includes(b.status)) throw bad('Invalid status.');
        const r = db.prepare('UPDATE vendors SET status = ? WHERE id = ? AND sample = 0').run(b.status, g[1]);
        if (!r.changes) throw new HttpError(404, 'Vendor not found.');
        return send(res, 200, { ok: true });
      }
      if (m === 'DELETE' && (g = /^\/api\/admin\/vendors\/([\w-]{1,40})$/.exec(p))) {
        removeFiles(g[1]); db.prepare('DELETE FROM vendors WHERE id = ? AND sample = 0').run(g[1]); return send(res, 200, { ok: true });
      }
      if (m === 'DELETE' && (g = /^\/api\/admin\/reviews\/(\d{1,12})$/.exec(p))) {
        db.prepare('DELETE FROM reviews WHERE id = ? AND sample = 0').run(Number(g[1])); return send(res, 200, { ok: true });
      }
    }
    throw new HttpError(404, 'Not found.');
  }

  const SEC = {
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  };
  function serveFile(res, file, cache) {
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, 'Not found.', SEC);
      res.writeHead(200, Object.assign({ 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': cache }, SEC));
      res.end(buf);
    });
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    try {
      Object.keys(SEC).forEach((k) => res.setHeader(k, SEC[k]));
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
      let g;
      if ((g = /^\/uploads\/([a-z0-9_]+\.(?:jpg|png|webp))$/.exec(url.pathname))) return serveFile(res, path.join(uploads, g[1]), 'public, max-age=31536000, immutable');
      const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
      const file = path.resolve(publicDir, rel);
      if (!file.startsWith(publicDir + path.sep)) throw new HttpError(404, 'Not found.');
      return serveFile(res, file, rel === 'index.html' ? 'no-cache' : 'public, max-age=3600');
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.code, { error: e.message });
      console.error(e);
      return send(res, 500, { error: 'Something went wrong on our side. Please try again.' });
    }
  });
  server.requestTimeout = 30000;
  return { server, db };
}

module.exports = { createApp };

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const { server } = createApp();
  server.listen(port, () => console.log('Vivaha is running on http://localhost:' + port));
}
