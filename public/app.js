'use strict';
(function () {
  var ICONS = {"hotel": "<rect x=\"22\" y=\"22\" width=\"56\" height=\"34\" rx=\"2\"/><path d=\"M14 56h72M38 56V40a12 12 0 0 1 24 0v16M30 30h6M64 30h6M50 14v8\"/><path d=\"M84 56c0-12 2-20 8-26M92 30c-6-1-10 0-12 4M92 30c4-3 8-3 11 0\"/>", "planner": "<rect x=\"26\" y=\"12\" width=\"48\" height=\"44\" rx=\"4\"/><path d=\"M26 24h48M38 8v8M62 8v8M36 34h8M48 34h8M60 34h4M36 44h8M48 44h8\"/><path d=\"M60 46l4 4 8-9\" />", "decor": "<path d=\"M24 58V30a26 26 0 0 1 52 0v28\"/><circle cx=\"24\" cy=\"30\" r=\"4\"/><circle cx=\"32\" cy=\"16\" r=\"4\"/><circle cx=\"50\" cy=\"8\" r=\"4\"/><circle cx=\"68\" cy=\"16\" r=\"4\"/><circle cx=\"76\" cy=\"30\" r=\"4\"/><path d=\"M14 58h72\"/>", "west": "<path d=\"M42 6l8 8 8-8 4 14-8 8 14 30H24l14-30-8-8z\"/><path d=\"M36 58h28\"/>", "trad": "<path d=\"M34 8c0 14 6 18 16 22 10-4 16-8 16-22\"/><path d=\"M50 30c-6 6-8 14-6 28M50 30c8 8 14 14 24 20M50 30c-4 10-2 18 2 28\"/><path d=\"M26 58h48\"/>", "ceremony": "<path d=\"M30 34h40c-2 14-10 22-20 22s-18-8-20-22z\"/><path d=\"M70 34c8-2 12 2 14 6M50 34c-8-6-6-14 0-22 6 8 8 16 0 22z\"/><path d=\"M38 60h24\"/>", "cake": "<rect x=\"34\" y=\"14\" width=\"32\" height=\"12\" rx=\"2\"/><rect x=\"24\" y=\"26\" width=\"52\" height=\"14\" rx=\"2\"/><rect x=\"14\" y=\"40\" width=\"72\" height=\"16\" rx=\"2\"/><path d=\"M50 14V6M46 8h8M14 56h72\"/>", "cards": "<rect x=\"16\" y=\"14\" width=\"68\" height=\"42\" rx=\"3\"/><path d=\"M16 16l34 24 34-24M16 54l24-20M84 54L60 34\"/>", "photo": "<rect x=\"14\" y=\"18\" width=\"72\" height=\"40\" rx=\"5\"/><circle cx=\"50\" cy=\"38\" r=\"12\"/><circle cx=\"50\" cy=\"38\" r=\"5\"/><path d=\"M34 18l4-8h24l4 8M74 26h6\"/>", "music": "<path d=\"M40 48V14l36-8v34\"/><circle cx=\"32\" cy=\"50\" r=\"8\"/><circle cx=\"68\" cy=\"42\" r=\"8\"/><path d=\"M40 24l36-8\"/>", "catering": "<path d=\"M18 46a32 28 0 0 1 64 0z\"/><path d=\"M12 52h76M50 14v4M14 58h72\"/>", "beauty": "<ellipse cx=\"50\" cy=\"26\" rx=\"20\" ry=\"18\"/><path d=\"M50 44v14M38 58h24M38 20c4 4 20 4 24 0\"/><path d=\"M80 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z\"/>", "cars": "<path d=\"M10 44l6-12c2-4 5-6 9-6h50c4 0 7 2 9 6l6 12v8H10z\"/><circle cx=\"28\" cy=\"52\" r=\"6\"/><circle cx=\"72\" cy=\"52\" r=\"6\"/><path d=\"M26 32h48M50 26v6\"/>", "extras": "<rect x=\"22\" y=\"28\" width=\"56\" height=\"30\" rx=\"2\"/><path d=\"M18 28h64v-8H18zM50 20v38M50 20c-8-14-20-8-14 0M50 20c8-14 20-8 14 0\"/>", "shop": "<path d=\"M22 22h56l4 34H18z\"/><path d=\"M36 30c0-14 28-14 28 0\"/>"};
  var CATS = [
    { id: 'all', label: 'All' },
    { id: 'hotel', label: 'Hotels & venues' },
    { id: 'planner', label: 'Planners' },
    { id: 'decor', label: 'Decoration' },
    { id: 'west', label: 'Western wear' },
    { id: 'trad', label: 'Traditional wear' },
    { id: 'ceremony', label: 'Ceremony & traditions' },
    { id: 'cake', label: 'Cake designers' },
    { id: 'cards', label: 'Wedding cards' },
    { id: 'photo', label: 'Photo & video' },
    { id: 'music', label: 'Music & DJ' },
    { id: 'catering', label: 'Catering' },
    { id: 'beauty', label: 'Bridal beauty' },
    { id: 'cars', label: 'Cars & transport' },
    { id: 'extras', label: 'Unique extras' },
    { id: 'shop', label: 'Shops' }
  ];
  var CAT_LABEL = { hotel: 'Hotel & venue', planner: 'Planner', decor: 'Decoration', west: 'Western wear', trad: 'Traditional wear', ceremony: 'Ceremony & traditions', cake: 'Cake designer', cards: 'Wedding cards', photo: 'Photo & video', music: 'Music & DJ', catering: 'Catering', beauty: 'Bridal beauty', cars: 'Cars & transport', extras: 'Unique extra', shop: 'Shop' };
  var UNIT = { hotel: 'per event package', planner: 'full planning', decor: 'per event', west: 'per outfit set', trad: 'per outfit set', ceremony: 'per ceremony', cake: 'per wedding cake', cards: 'typical order', photo: 'per wedding', music: 'per event', catering: 'per guest', beauty: 'bride and groom package', cars: 'per day', extras: 'per event', shop: 'typical order' };
  var STANDARD_DISTRICTS = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Galle', 'Matara', 'Jaffna', 'Negombo', 'Nuwara Eliya', 'Kurunegala', 'Anuradhapura', 'Batticaloa', 'Ratnapura', 'Badulla', 'Bentota', 'Hambantota', 'Trincomalee'];
  var SOCIAL = [['fb', 'Facebook'], ['ig', 'Instagram'], ['tt', 'TikTok'], ['yt', 'YouTube'], ['web', 'Website']];
  var MAX_PHOTOS = 8;

  var V = [], me = null, details = {};
  var openId = null, myVendor = null, formPhotos = [], delArmed = false, authMode = 'login';

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var favs = store.get('vivaha-favs', []).map(function (x) { x = String(x); return /^\d+$/.test(x) ? 's' + x : x; });
  var profile = store.get('vivaha-profile', { names: '', date: '', guests: '', budget: '' });
  var state = { cat: 'all', q: '', district: 'all', sort: 'rating' };

  function $(id) { return document.getElementById(id); }
  function lkr(n) { return 'LKR ' + Number(n).toLocaleString('en-US'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stars(n) { var r = Math.round(n); return '★★★★★'.slice(0, r) + '☆☆☆☆☆'.slice(0, 5 - r); }
  function lines(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function hue(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360; return h; }
  function okImg(s) { return typeof s === 'string' && /^(\/uploads\/[a-z0-9_]+\.(jpg|png|webp)|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+)$/.test(s) ? s : ''; }
  function safeUrl(u) {
    u = String(u || '').trim(); if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { var x = new URL(u); return (x.protocol === 'http:' || x.protocol === 'https:') && x.hostname.indexOf('.') > 0 ? x.href : ''; } catch (e) { return ''; }
  }
  function digits(n) { var d = String(n || '').replace(/\D/g, ''); return d.charAt(0) === '0' ? '94' + d.slice(1) : d; }
  function byId(id) { return V.filter(function (v) { return v.id === id; })[0]; }
  function cost(v) { return v.c === 'catering' ? v.p * (Number(profile.guests) || 0) : v.p; }

  function api(method, url, body) {
    var opts = { method: method, credentials: 'same-origin', headers: { 'X-Requested-With': 'vivaha' } };
    if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    return fetch(url, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; }
        return j;
      });
    }, function () { throw new Error('Could not reach the server. Check your connection and try again.'); });
  }

  // ---------- vendors ----------
  function prep(v) { v.h = hue(v.id); v.live = !v.sample; v.cover = okImg(v.cover); v.social = v.social || {}; return v; }
  function loadVendors() {
    return api('GET', '/api/vendors').then(function (r) {
      V = r.vendors.map(prep); buildDistricts(); renderGrid(); renderMine();
    }, function () { $('count').textContent = 'Vendors could not be loaded. Please refresh the page.'; });
  }
  function buildDistricts() {
    var cur = state.district;
    var ds = ['all'].concat(Array.from(new Set(V.map(function (v) { return v.d; }).filter(Boolean))).sort());
    $('district').innerHTML = ds.map(function (d) { return '<option value="' + esc(d) + '">' + (d === 'all' ? 'All districts' : esc(d)) + '</option>'; }).join('');
    $('district').value = ds.indexOf(cur) >= 0 ? cur : 'all';
    state.district = $('district').value;
  }
  $('cats').innerHTML = CATS.map(function (c) { return '<button type="button" data-c="' + c.id + '" aria-pressed="' + (c.id === 'all') + '">' + c.label + '</button>'; }).join('');
  $('fCat').innerHTML = CATS.slice(1).map(function (c) { return '<option value="' + c.id + '">' + c.label + '</option>'; }).join('');
  $('fDistrict').innerHTML = STANDARD_DISTRICTS.map(function (d) { return '<option>' + d + '</option>'; }).join('');

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = V.filter(function (v) {
      if (state.cat !== 'all' && v.c !== state.cat) return false;
      if (state.district !== 'all' && v.d !== state.district) return false;
      if (q && (v.n + ' ' + v.s + ' ' + v.d + ' ' + CAT_LABEL[v.c]).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    list.sort(function (a, b) {
      if (state.sort === 'low') return a.p - b.p;
      if (state.sort === 'high') return b.p - a.p;
      if (state.sort === 'reviews') return b.reviews - a.reviews;
      return b.rating - a.rating;
    });
    return list;
  }

  var HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-4.4-9.5-9A5.5 5.5 0 0 1 12 6.5 5.5 5.5 0 0 1 21.5 12C19 16.6 12 21 12 21z"/></svg>';
  function iconSvg(c) { return '<svg class="ico" viewBox="0 0 100 64" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[c] || ICONS.extras) + '</svg>'; }
  function bg(v) { return 'linear-gradient(135deg,hsl(' + v.h + ',45%,32%),hsl(' + ((v.h + 40) % 360) + ',50%,46%))'; }
  function socialHtml(v) {
    var out = '';
    SOCIAL.forEach(function (p) {
      var val = v.social && v.social[p[0]]; if (!val) return;
      if (v.live) { var u = safeUrl(val); if (u) out += '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + p[1] + '</a>'; }
      else out += '<span class="sm">' + p[1] + ' @' + esc(val) + '</span>';
    });
    return out;
  }

  function renderGrid() {
    var list = filtered();
    $('count').textContent = list.length + (list.length === 1 ? ' vendor' : ' vendors');
    if (!list.length) { $('grid').innerHTML = '<div class="empty">No vendors match. Try another category, district or search word.</div>'; return; }
    $('grid').innerHTML = list.map(function (v) {
      var isFav = favs.indexOf(v.id) >= 0, soc = socialHtml(v);
      return '<article class="card">' +
        '<div class="art" style="background:' + bg(v) + '">' + (v.cover ? '<img class="cov" loading="lazy" alt="" src="' + esc(v.cover) + '">' : iconSvg(v.c)) +
        '<div class="tag">' + esc(CAT_LABEL[v.c] || '') + '</div>' + (v.live ? '<div class="pro">Joined</div>' : '') +
        '<button class="fav" data-fav="' + esc(v.id) + '" aria-pressed="' + isFav + '" aria-label="' + (isFav ? 'Remove ' : 'Save ') + esc(v.n) + (isFav ? ' from shortlist' : ' to shortlist') + '">' + HEART + '</button></div>' +
        '<div class="body"><h3>' + esc(v.n) + '</h3>' +
        '<div class="meta">' + esc(v.d) + (v.s ? ' · ' + esc(v.s) : '') + '</div>' +
        '<div class="rate"><span class="stars" aria-hidden="true">' + stars(v.rating) + '</span><b>' + (v.reviews ? v.rating.toFixed(1) : 'New') + '</b><span class="meta">(' + v.reviews + ' reviews)</span></div>' +
        (soc ? '<div class="chips soc">' + soc + '</div>' : '') +
        '<div class="foot"><div><div class="price">From ' + lkr(v.p) + '</div><div class="meta">' + esc(UNIT[v.c] || '') + '</div></div>' +
        '<div class="acts"><button class="btn ghost" data-prof="' + esc(v.id) + '">View profile</button><button class="btn" data-contact="' + esc(v.id) + '">Contact</button></div></div></div></article>';
    }).join('');
  }

  function renderMine() {
    $('favCount').textContent = favs.length;
    var items = favs.map(byId).filter(Boolean);
    $('short').innerHTML = items.length ? items.map(function (v) {
      return '<div class="item"><div class="n"><b>' + esc(v.n) + '</b><span class="meta">' + esc(CAT_LABEL[v.c]) + ' · ' + esc(v.d) + (v.c === 'catering' ? ' · ' + lkr(v.p) + ' x ' + (Number(profile.guests) || 0) + ' guests' : '') + '</span></div>' +
        '<div style="text-align:right"><div class="price">' + lkr(cost(v)) + '</div><button class="rm" data-rm="' + esc(v.id) + '">Remove</button></div></div>';
    }).join('') : '<div class="meta">Nothing saved yet. Tap the heart on any vendor in Browse to add it here.</div>';
    var sum = items.reduce(function (s, v) { return s + cost(v); }, 0);
    $('sum').textContent = lkr(sum);
    var b = Number(profile.budget) || 0, pct = b ? Math.min(100, Math.round(sum / b * 100)) : 0;
    $('barFill').style.width = pct + '%';
    if (!b) $('budgetNote').textContent = 'Enter a total budget to see how much your shortlist uses.';
    else if (sum > b) $('budgetNote').innerHTML = '<span class="over">' + lkr(sum - b) + ' over your budget of ' + lkr(b) + '.</span>';
    else $('budgetNote').textContent = lkr(b - sum) + ' left of your ' + lkr(b) + ' budget (' + pct + '% used).';
    renderCountdown();
  }
  function renderCountdown() {
    var el = $('countdown');
    if (!profile.date) { el.innerHTML = '<div class="meta">Pick a date to start the countdown.</div>'; return; }
    var t = new Date(profile.date + 'T00:00:00'), now = new Date(); now.setHours(0, 0, 0, 0);
    var days = Math.round((t - now) / 86400000), who = profile.names ? esc(profile.names) + ': ' : '';
    if (days > 0) el.innerHTML = '<div class="countdown">' + days + ' days</div><div class="meta">' + who + 'to go until ' + t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '</div>';
    else if (days === 0) el.innerHTML = '<div class="countdown">Today</div><div class="meta">' + who + 'your wedding day.</div>';
    else el.innerHTML = '<div class="meta">That date has passed. Choose your wedding date.</div>';
  }

  // ---------- profile dialog ----------
  function fetchDetail(id, fresh) {
    if (!fresh && details[id]) return Promise.resolve(details[id]);
    return api('GET', '/api/vendors/' + encodeURIComponent(id)).then(function (d) { prep(d); details[id] = d; return d; });
  }
  function renderProfile(v) {
    $('pTitle').textContent = v.n;
    $('pMeta').textContent = CAT_LABEL[v.c] + ' · ' + v.d + ' · ' + (v.reviews ? v.rating.toFixed(1) + ' average from ' + v.reviews + ' reviews' : 'No reviews yet');
    var cov = $('pCover'); cov.innerHTML = '';
    var first = v.photos && v.photos[0] ? okImg(v.photos[0].url) : '';
    if (first) cov.style.background = 'url("' + first + '") center / cover'; else { cov.style.background = bg(v); cov.innerHTML = iconSvg(v.c); }
    var h = '';
    if (!v.live) h += '<div class="note">This is a made-up sample listing. It has no real contact details.</div>';
    if (v.live && v.status !== 'approved') h += '<div class="note">This listing is <b>' + esc(v.status) + '</b> and only you and the admin can see it.</div>';
    if (v.s) h += '<div><h4>Summary</h4><p>' + esc(v.s) + '</p></div>';
    h += '<div><h4>Starting price</h4><p class="price">' + lkr(v.p) + ' <span class="meta">' + esc(UNIT[v.c]) + '</span></p></div>';
    if (v.about) h += '<div><h4>About</h4><p class="pre">' + esc(v.about) + '</p></div>';
    var smp = lines(v.samples);
    if (smp.length) h += '<div><h4>Sample work and packages</h4><ul style="margin:0;padding-left:20px;display:grid;gap:4px">' + smp.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    var how = lines(v.how);
    if (how.length) h += '<div><h4>How we work</h4><ol>' + how.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
    if (v.photos && v.photos.length) h += '<div><h4>Photos of our work</h4><div class="gal">' + v.photos.map(function (p) {
      return '<figure><img loading="lazy" alt="' + esc(p.caption || 'Work by ' + v.n) + '" src="' + esc(okImg(p.url)) + '">' + (p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div></div>';
    if (v.live) {
      var ph = (v.phones || []).filter(Boolean);
      if (ph.length || v.wa) h += '<div><h4>Contact numbers</h4><div class="phones">' + ph.map(function (p) {
        return '<div class="phone"><b>' + esc(p) + '</b><a href="tel:' + esc(p.replace(/[^\d+]/g, '')) + '" class="rm">Call</a></div>';
      }).join('') + (v.wa ? '<div class="phone"><span class="meta">WhatsApp</span><b>' + esc(v.wa) + '</b></div>' : '') + '</div></div>';
    }
    var chips = socialHtml(v);
    if (chips) h += '<div><h4>Find us online</h4><div class="chips">' + chips + '</div>' + (v.live ? '' : '<div class="meta" style="margin-top:6px">Sample handles, not real accounts.</div>') + '</div>';
    $('pBody').innerHTML = h;
    $('pFav').textContent = favs.indexOf(v.id) >= 0 ? 'Remove from shortlist' : 'Save to shortlist';
    $('pRevs').innerHTML = '<h4 style="font-family:var(--font-body);font-size:0.78rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--muted);margin:0">Reviews</h4>' +
      ((v.reviewList || []).length ? v.reviewList.map(function (r) {
        return '<div class="rev"><div class="who"><span>' + esc(r.n) + (r.sample ? ' <span class="smp">Sample</span>' : '') + '</span><span class="stars" aria-label="' + r.r + ' out of 5">' + stars(r.r) + '</span></div><p>' + esc(r.t) + '</p></div>';
      }).join('') : '<div class="meta">No reviews yet.</div>');
    var gate = $('revGate'), form = $('revForm'), msg = '';
    if (!v.live) msg = 'Sample listings cannot be reviewed.';
    else if (!me) msg = 'Log in to write a review.';
    else if (myVendor && myVendor.id === v.id) msg = 'You cannot review your own business.';
    gate.hidden = !msg; form.hidden = !!msg;
    gate.innerHTML = esc(msg) + (msg === 'Log in to write a review.' ? ' <button class="rm" type="button" id="revLogin">Log in or sign up</button>' : '');
  }
  function openProfile(id) {
    openId = id; $('toast').textContent = '';
    fetchDetail(id, true).then(function (d) { if (openId === id) { renderProfile(d); if (!$('pDlg').open) $('pDlg').showModal(); } }, function (e) { alert_(e.message); });
  }
  function alert_(m) { $('count').textContent = m; }

  // ---------- contact ----------
  function buildMsg(v) {
    var others = favs.filter(function (id) { return id !== v.id; }).map(byId).filter(Boolean).map(function (x) { return x.n; });
    var when = profile.date ? ' on ' + new Date(profile.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return [
      'Hello ' + v.n + ',', '',
      'We are planning our wedding' + when + '.' + (profile.names ? ' We are ' + profile.names + '.' : ''),
      profile.guests ? 'Expected guests: ' + profile.guests : '',
      profile.budget ? 'Total budget: ' + lkr(profile.budget) : '',
      others.length ? 'Other vendors we are considering: ' + others.join(', ') + '.' : '', '',
      'Are you available on our date? Please share your packages and a quote for your ' + CAT_LABEL[v.c].toLowerCase() + ' services.', '',
      'Thank you'
    ].filter(function (l, i, a) { return !(l === '' && (i === 0 || a[i - 1] === '')); }).join('\n');
  }
  function syncWa() {
    var v = byId($('cTo').value), d = v && details[v.id], num = v && v.live && d ? digits(d.wa || (d.phones || [])[0]) : '';
    $('cWa').href = 'https://wa.me/' + num + '?text=' + encodeURIComponent($('cMsg').value);
    $('cWa').textContent = num ? 'Open WhatsApp chat' : 'Open WhatsApp';
    $('cHelp').textContent = num ? 'WhatsApp opens a chat with this vendor with your message filled in. Nothing is sent until you press send there.' : 'This vendor has no phone number on file. Copy the message, or open WhatsApp and choose a contact yourself.';
  }
  function fillMsg() {
    var v = byId($('cTo').value); if (!v) return;
    $('cMsg').value = buildMsg(v); syncWa();
    if (v.live && !details[v.id]) fetchDetail(v.id).then(function () { if ($('cTo').value === v.id) syncWa(); }, function () {});
  }
  function openContact(id) {
    $('cTo').innerHTML = V.map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.n) + ' (' + esc(CAT_LABEL[v.c]) + ', ' + esc(v.d) + ')</option>'; }).join('');
    $('cTo').value = id; $('cToast').textContent = ''; fillMsg(); $('cDlg').showModal();
  }

  // ---------- accounts ----------
  function renderAuth() {
    var box = $('authBox');
    box.innerHTML = me ? '<span class="who">' + esc(me.name) + '</span><button class="btn ghost" type="button" id="logoutBtn">Log out</button>' : '<button class="btn" type="button" id="loginBtn">Log in</button>';
    $('tab-admin').hidden = !(me && me.role === 'admin');
    if (!(me && me.role === 'admin') && !$('view-admin').hidden) showView('browse');
  }
  function setAuthMode(m) {
    authMode = m; var su = m === 'signup';
    $('aTabLogin').setAttribute('aria-selected', !su); $('aTabSignup').setAttribute('aria-selected', su);
    $('aNameF').hidden = !su; $('aRoleF').hidden = !su; $('aSubmit').textContent = su ? 'Create account' : 'Log in';
    $('aTitle').textContent = su ? 'Create your account' : 'Welcome back';
    $('aPass').setAttribute('autocomplete', su ? 'new-password' : 'current-password'); $('aErr').textContent = '';
  }
  function openAuth(mode, role) {
    setAuthMode(mode);
    var rr = document.querySelector('input[name=aRole][value=' + (role || 'couple') + ']'); if (rr) rr.checked = true;
    $('aDlg').showModal();
  }
  function afterAuth() {
    renderAuth(); details = {}; myVendor = null; filledForm = false; $('bizForm').reset(); formPhotos = []; renderThumbs(); $('bizStatus').hidden = true; $('fToast').textContent = ''; $('fErr').textContent = '';
    if (!$('view-biz').hidden) enterBiz();
    if (!$('view-admin').hidden) enterAdmin();
    if (openId) openProfile(openId);
  }
  function loadMe() {
    return api('GET', '/api/me').then(function (r) { me = r.user; renderAuth(); }, function () { me = null; renderAuth(); });
  }

  // ---------- views ----------
  function showView(view) {
    ['browse', 'mine', 'biz', 'admin'].forEach(function (k) { $('view-' + k).hidden = view !== k; $('tab-' + k).setAttribute('aria-selected', view === k); });
    if (view === 'mine') renderMine();
    if (view === 'biz') enterBiz();
    if (view === 'admin') enterAdmin();
    window.scrollTo(0, 0);
  }

  // ---------- business form ----------
  var filledForm = false;
  function statusBadge(v) {
    var t = { pending: 'Waiting for approval. Couples cannot see your profile yet.', approved: 'Live. Couples can find you in Browse.', rejected: 'Not approved. Update your profile and save to send it for review again.' };
    return '<div class="box"><span class="status ' + esc(v.status) + '">' + esc(v.status) + '</span> <span>' + t[v.status] + '</span></div>';
  }
  function enterBiz() {
    var gate = $('bizGate'), form = $('bizForm'), st = $('bizStatus');
    gate.hidden = true; form.hidden = true; st.hidden = true;
    if (!me) { $('bizGateMsg').textContent = 'Create a business account or log in to add your business.'; gate.hidden = false; return; }
    if (me.role !== 'vendor') { $('bizGateMsg').textContent = 'You are logged in with a couple account. Create a business account to list a business.'; gate.hidden = false; return; }
    form.hidden = false;
    if (filledForm) return;
    api('GET', '/api/my/vendor').then(function (r) { myVendor = r.vendor; filledForm = true; fillForm(); }, function (e) { $('fErr').textContent = e.message; });
  }
  function renderThumbs() {
    $('thumbs').innerHTML = formPhotos.map(function (p, i) {
      return '<div class="thumb"><img alt="Photo ' + (i + 1) + '" src="' + esc(okImg(p.data)) + '"><input data-cap="' + i + '" aria-label="Caption for photo ' + (i + 1) + '" maxlength="80" placeholder="Caption (optional)" value="' + esc(p.caption) + '"><button class="rm" type="button" data-delp="' + i + '">Remove photo</button></div>';
    }).join('');
    $('fPhotos').disabled = formPhotos.length >= MAX_PHOTOS;
  }
  function fillForm() {
    var d = myVendor, st = $('bizStatus');
    st.hidden = !d; if (d) st.innerHTML = statusBadge(d);
    $('fDel').hidden = !d;
    if (!d) { formPhotos = []; renderThumbs(); return; }
    $('fName').value = d.n; $('fCat').value = d.c; $('fDistrict').value = STANDARD_DISTRICTS.indexOf(d.d) >= 0 ? d.d : 'Colombo';
    $('fPrice').value = d.p || ''; $('fTag').value = d.s || ''; $('fAbout').value = d.about || ''; $('fSamples').value = d.samples || ''; $('fHow').value = d.how || '';
    var ph = d.phones || []; $('fP1').value = ph[0] || ''; $('fP2').value = ph[1] || ''; $('fP3').value = ph[2] || ''; $('fWa').value = d.wa || '';
    var s = d.social || {}; $('fFb').value = s.fb || ''; $('fIg').value = s.ig || ''; $('fTt').value = s.tt || ''; $('fYt').value = s.yt || ''; $('fWeb').value = s.web || '';
    formPhotos = (d.photos || []).map(function (p) { return { id: p.id, data: p.url, caption: p.caption || '', isNew: false }; });
    renderThumbs();
  }
  function loadImage(src) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = src; }); }
  function shrink(src, max, q) {
    return loadImage(src).then(function (im) {
      var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', q);
    });
  }
  function fitPhoto(file) {
    var url = URL.createObjectURL(file), tries = [[1000, 0.75], [800, 0.65], [640, 0.55], [480, 0.5]], i = 0;
    function next() { return shrink(url, tries[i][0], tries[i][1]).then(function (d) { if (d.length > 420000 && i < tries.length - 1) { i++; return next(); } return d; }); }
    return next().then(function (d) { URL.revokeObjectURL(url); return d; }, function (e) { URL.revokeObjectURL(url); throw e; });
  }

  // ---------- admin ----------
  function enterAdmin() {
    if (!(me && me.role === 'admin')) return;
    api('GET', '/api/admin/overview').then(function (r) {
      $('admListings').innerHTML = r.vendors.length ? r.vendors.map(function (v) {
        return '<div class="admrow"><div class="n"><b>' + esc(v.n) + '</b> <span class="status ' + esc(v.status) + '">' + esc(v.status) + '</span><div class="meta">' + esc(CAT_LABEL[v.c] || v.c) + ' · ' + esc(v.d) + ' · ' + esc(v.email || '') + '</div></div>' +
          '<div class="acts"><button class="btn ghost" data-adm="view" data-id="' + esc(v.id) + '">View</button>' +
          (v.status !== 'approved' ? '<button class="btn" data-adm="approved" data-id="' + esc(v.id) + '">Approve</button>' : '') +
          (v.status !== 'rejected' ? '<button class="btn ghost" data-adm="rejected" data-id="' + esc(v.id) + '">Reject</button>' : '') +
          '<button class="danger" data-adm="delete" data-id="' + esc(v.id) + '">Delete</button></div></div>';
      }).join('') : '<div class="meta">No businesses have signed up yet.</div>';
      $('admReviews').innerHTML = r.reviews.length ? r.reviews.map(function (x) {
        return '<div class="admrow"><div class="n"><b>' + esc(x.vendor) + '</b> <span class="stars">' + stars(x.rating) + '</span><div class="meta">' + esc(x.name) + ': ' + esc(x.text) + '</div></div><div class="acts"><button class="danger" data-rdel="' + x.id + '">Delete</button></div></div>';
      }).join('') : '<div class="meta">No reviews yet.</div>';
    }, function (e) { $('admListings').textContent = e.message; });
  }

  // ---------- events ----------
  document.querySelector('.mainnav').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) showView(b.getAttribute('data-view')); });
  $('authBox').addEventListener('click', function (e) {
    if (e.target.id === 'loginBtn') openAuth('login');
    if (e.target.id === 'logoutBtn') api('POST', '/api/auth/logout', {}).then(function () { me = null; afterAuth(); });
  });
  $('bizSignup').addEventListener('click', function () { openAuth('signup', 'vendor'); });
  $('bizLogin').addEventListener('click', function () { openAuth('login'); });
  $('pRevs').addEventListener('click', function () {});
  $('pDlg').addEventListener('click', function (e) { if (e.target === $('pDlg')) $('pDlg').close(); if (e.target.id === 'revLogin') { $('pDlg').close(); openAuth('login'); } });
  $('aTabLogin').addEventListener('click', function () { setAuthMode('login'); });
  $('aTabSignup').addEventListener('click', function () { setAuthMode('signup'); });
  $('aClose').addEventListener('click', function () { $('aDlg').close(); });
  $('aDlg').addEventListener('click', function (e) { if (e.target === $('aDlg')) $('aDlg').close(); });
  $('aForm').addEventListener('submit', function (e) {
    e.preventDefault(); $('aErr').textContent = '';
    var su = authMode === 'signup';
    var body = { email: $('aEmail').value.trim(), password: $('aPass').value };
    if (su) { body.name = $('aName').value.trim(); body.role = document.querySelector('input[name=aRole]:checked').value; }
    $('aSubmit').disabled = true;
    api('POST', su ? '/api/auth/register' : '/api/auth/login', body).then(function (r) {
      me = r.user; $('aPass').value = ''; $('aDlg').close(); afterAuth();
      if (su && me.role === 'vendor') showView('biz');
    }, function (x) { $('aErr').textContent = x.message; }).then(function () { $('aSubmit').disabled = false; });
  });

  $('cats').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.cat = b.getAttribute('data-c');
    Array.prototype.forEach.call($('cats').children, function (x) { x.setAttribute('aria-pressed', x === b); });
    renderGrid();
  });
  $('q').addEventListener('input', function (e) { state.q = e.target.value; renderGrid(); });
  $('district').addEventListener('change', function (e) { state.district = e.target.value; renderGrid(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; renderGrid(); });
  function toggleFav(id) {
    var i = favs.indexOf(id); if (i >= 0) favs.splice(i, 1); else favs.push(id);
    store.set('vivaha-favs', favs); renderGrid(); renderMine();
  }
  $('grid').addEventListener('click', function (e) {
    var f = e.target.closest('[data-fav]'); if (f) { toggleFav(f.getAttribute('data-fav')); return; }
    var c = e.target.closest('[data-contact]'); if (c) { openContact(c.getAttribute('data-contact')); return; }
    var p = e.target.closest('[data-prof]'); if (p) openProfile(p.getAttribute('data-prof'));
  });
  $('short').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) toggleFav(b.getAttribute('data-rm')); });
  $('pClose').addEventListener('click', function () { $('pDlg').close(); });
  $('pDlg').addEventListener('close', function () { openId = null; });
  $('pFav').addEventListener('click', function () { if (openId) { toggleFav(openId); if (details[openId]) renderProfile(details[openId]); } });
  $('pContact').addEventListener('click', function () { if (openId) { var id = openId; $('pDlg').close(); openContact(id); } });
  $('revForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = openId; if (!id) return;
    $('toast').textContent = '';
    api('POST', '/api/vendors/' + encodeURIComponent(id) + '/reviews', { rating: Number($('rStars').value), text: $('rText').value.trim() }).then(function (r) {
      $('revForm').reset(); $('rStars').value = '5';
      return Promise.all([loadVendors(), fetchDetail(id, true)]).then(function (x) { if (openId === id) renderProfile(x[1]); $('toast').textContent = r.updated ? 'Your review was updated.' : 'Review posted. Thank you.'; });
    }, function (x) { $('toast').textContent = x.message; });
  });
  ['Names', 'Date', 'Guests', 'Budget'].forEach(function (k) {
    var el = $('p' + k), key = k.toLowerCase();
    el.value = profile[key] || '';
    el.addEventListener('input', function () { profile[key] = el.value; store.set('vivaha-profile', profile); renderMine(); });
  });
  $('cTo').addEventListener('change', fillMsg);
  $('cMsg').addEventListener('input', syncWa);
  $('cClose').addEventListener('click', function () { $('cDlg').close(); });
  $('cDlg').addEventListener('click', function (e) { if (e.target === $('cDlg')) $('cDlg').close(); });
  $('cCopy').addEventListener('click', function () {
    function fallback() { $('cMsg').focus(); $('cMsg').select(); $('cToast').textContent = 'Message selected. Copy it with your keyboard or long-press.'; }
    try { navigator.clipboard.writeText($('cMsg').value).then(function () { $('cToast').textContent = 'Message copied.'; }, fallback); } catch (e) { fallback(); }
  });
  $('askPlanner').addEventListener('click', function () {
    var top = V.filter(function (v) { return v.c === 'planner'; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    if (top) openContact(top.id);
  });

  $('fPhotos').addEventListener('change', function (e) {
    var input = e.target, files = Array.prototype.slice.call(input.files || [], 0, MAX_PHOTOS - formPhotos.length);
    $('fErr').textContent = '';
    files.reduce(function (p, f) {
      return p.then(function () { return fitPhoto(f).then(function (d) { formPhotos.push({ data: d, caption: '', isNew: true }); }, function () { $('fErr').textContent = 'One of the files could not be read as a photo.'; }); });
    }, Promise.resolve()).then(function () { input.value = ''; renderThumbs(); });
  });
  $('thumbs').addEventListener('input', function (e) { var i = e.target.getAttribute('data-cap'); if (i != null && formPhotos[i]) formPhotos[i].caption = e.target.value; });
  $('thumbs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-delp]'); if (!b) return;
    formPhotos.splice(Number(b.getAttribute('data-delp')), 1); renderThumbs();
  });
  $('fDel').addEventListener('click', function () {
    if (!delArmed) { delArmed = true; $('fDel').textContent = 'Click again to remove'; return; }
    delArmed = false; $('fDel').textContent = 'Remove my listing';
    api('DELETE', '/api/my/vendor').then(function () { myVendor = null; $('bizForm').reset(); fillForm(); $('fToast').textContent = 'Your listing was removed.'; return loadVendors(); }, function (x) { $('fErr').textContent = x.message; });
  });
  $('bizForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('fErr'); err.textContent = ''; $('fToast').textContent = '';
    var phones = [$('fP1').value, $('fP2').value, $('fP3').value].map(function (x) { return x.trim(); }).filter(Boolean);
    if (!$('fName').value.trim()) { err.textContent = 'Enter your business name.'; $('fName').focus(); return; }
    if (!phones.length) { err.textContent = 'Add at least one phone number so couples can reach you.'; $('fP1').focus(); return; }
    var body = { n: $('fName').value.trim(), c: $('fCat').value, d: $('fDistrict').value, s: $('fTag').value.trim(), p: Number($('fPrice').value) || 0,
      about: $('fAbout').value.trim(), samples: $('fSamples').value.trim(), how: $('fHow').value.trim(), phones: phones, wa: $('fWa').value.trim(),
      social: { fb: $('fFb').value.trim(), ig: $('fIg').value.trim(), tt: $('fTt').value.trim(), yt: $('fYt').value.trim(), web: $('fWeb').value.trim() },
      photos: formPhotos.map(function (p) { return p.isNew ? { data: p.data, caption: p.caption.trim() } : { id: p.id, caption: p.caption.trim() }; }) };
    $('fSave').disabled = true; $('fSave').textContent = 'Saving…';
    api('PUT', '/api/my/vendor', body).then(function (r) {
      myVendor = r.vendor; fillForm(); details = {};
      $('fToast').textContent = r.vendor.status === 'approved' ? 'Saved. Your changes are live.' : 'Saved. We will review your profile soon.';
      return loadVendors();
    }, function (x) { err.textContent = x.message; }).then(function () { $('fSave').disabled = false; $('fSave').textContent = 'Save my profile'; });
  });

  var armed = null;
  $('view-admin').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var act = b.getAttribute('data-adm'), id = b.getAttribute('data-id'), rid = b.getAttribute('data-rdel');
    if (act === 'view') { openProfile(id); return; }
    var key = act ? act + id : 'r' + rid;
    if ((act === 'delete' || rid) && armed !== key) { armed = key; b.textContent = 'Click again to delete'; return; }
    armed = null;
    var p = rid ? api('DELETE', '/api/admin/reviews/' + rid) : act === 'delete' ? api('DELETE', '/api/admin/vendors/' + encodeURIComponent(id)) : api('POST', '/api/admin/vendors/' + encodeURIComponent(id) + '/status', { status: act });
    p.then(function () { details = {}; enterAdmin(); return loadVendors(); }, function (x) { $('admListings').insertAdjacentText('afterbegin', x.message); });
  });

  setAuthMode('login');
  buildDistricts();
  renderMine();
  loadMe().then(loadVendors);
})();
