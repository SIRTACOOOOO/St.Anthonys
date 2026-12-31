// node tools/fetch-data.js [--only=feeds,shops,readings,bible,catechism]
// Runs on GitHub Actions (see .github/workflows/update-data.yml), server-side, so browser CORS never applies.
// It writes static JSON/text under data/ which the site reads first (same origin, works offline).
//
// What is stored, and why that is permitted:
//   feeds.json        headlines, links, ~260-char excerpts from public RSS feeds (never full articles)
//   shops.json        product title/price/image URL/link from stores' public Shopify catalogs
//   readings.json     the public catholic-readings-api JSON for the next few weeks
//   tlm/<date>.json  Traditional Mass propers (Missale Meum API, MIT; texts from open-source Divinum Officium)
//   bible/drb/*.json  Douay-Rheims (Challoner, 1899) — public domain
//   books.json        title + link list of FishEaters' Catholic Library (links only; files stay on FishEaters)
//   fe-saints-db.json  FishEaters saints database: per saint rank, colour, Mass, symbols, relics, patronage, feast and page links (facts only, no page text)
//   ml-saints.json    name + link list of mycatholic.life's saints directory (links only)
//   miracles.json     Eucharistic miracles directory: name, country/section, year, category and the ORIGINAL url (metadata only; article text stays on miracolieucaristici.org)
//   miracle-posters.json  poster categories, captions and ORIGINAL image urls (no pictures are copied)
//   catechism/bal*.txt Baltimore Catechisms 1-3 from Project Gutenberg — public domain
// NOT stored: the Catechism of the Catholic Church (copyright USCCB/LEV), FishEaters, New Advent articles,
// full text of any blog post. Those are only ever read live, one page at a time, with a link to the original.
// A failure never wipes data: whatever was fetched earlier is kept for any source that fails this run.
const fs = require('fs'), path = require('path'), vm = require('vm');
const only = ((process.argv.find((a) => a.startsWith('--only=')) || '').slice(7) || 'feeds,shops,readings,tlm,bible,catechism,books,fesaints,fedb,mlsaints,miracles,posters,catdocs,byzcal,sitemaps').split(',');
const root = path.join(__dirname, '..'), out = process.env.DATA_DIR || path.join(root, 'data'); fs.mkdirSync(out, { recursive: true });
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'src/data.js'), 'utf8') + '\n;this.FEEDS=FEEDS;this.STORES=STORES;', ctx);
const { FEEDS, STORES } = ctx;
// Douay-Rheims book ids/aliases come from the same code the site uses, so they can never drift apart.
const pg = fs.readFileSync(path.join(__dirname, 'src/pages1.js'), 'utf8'); const bx = {}; vm.createContext(bx);
vm.runInContext(pg.slice(pg.indexOf('const DRB_SLUGS'), pg.indexOf('const SINGLE_CH')) + '\n;this.DRB_BOOKS=DRB_BOOKS;this.DRB_ALIAS=DRB_ALIAS;this.normName=normName;this.HAO_ALIAS=HAO_ALIAS;', bx);
const { DRB_BOOKS, DRB_ALIAS, normName, HAO_ALIAS } = bx;

const UA = { 'user-agent': 'StAnthonysCatholicSearch/1.0 (+https://github.com/SIRTACOOOOO/St.Anthonys; static snapshot)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(u, tries) {
  let err; tries = tries || 3;
  for (let i = 0; i < tries; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 25000);
    try {
      const r = await fetch(u, { signal: c.signal, headers: UA });
      if (r.status === 429 || r.status >= 500) { err = new Error('HTTP ' + r.status); await sleep((process.env.FAST ? 1 : 1500) * (i + 1) * (r.status === 429 ? 3 : 1)); continue; }
      if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { final: true });
      return await r.text();
    } catch (e) { err = e; if (e.final) break; await sleep((process.env.FAST ? 1 : 1000) * (i + 1)); } finally { clearTimeout(t); }
  }
  throw err;
}
const jget = async (u, n) => JSON.parse(await get(u, n));
const readOld = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')); } catch (e) { return d; } };
const write = (f, o) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof o === 'string' ? o : JSON.stringify(o)); };
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = items[i++]; await fn(k); } })); }
const manifest = readOld('manifest.json', {}); const now = new Date().toISOString();

const tag = (x, t) => { const m = x.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>', 'i')); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : ''; };
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ent[n.toLowerCase()] || m).replace(/\s+/g, ' ').trim();
const host = (u) => new URL(u).hostname.replace(/^www\./, '');

async function doFeeds() {
  const old = readOld('feeds.json', { items: [], status: {} }); const status = {}, fresh = [];
  await pool(FEEDS, 4, async (f) => {
    try {
      const x = await get(f.url);
      const its = (x.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || []).slice(0, 15).map((it) => {
        let link = tag(it, 'link'); const h = it.match(/<link[^>]*href="([^"]+)"/i); if (h) link = h[1]; const title = text(tag(it, 'title')); if (!title || !link) return null;
        return { id: f.id + ':' + link, title, link, date: Date.parse(tag(it, 'pubDate') || tag(it, 'published') || tag(it, 'updated')) || 0, source: f.name, host: host(f.site), excerpt: text(tag(it, 'description') || tag(it, 'summary')).slice(0, 260), content: '', mine: false };
      }).filter(Boolean);
      if (!its.length) throw new Error('no items in feed'); fresh.push(...its); status[f.id] = 'ok';
    } catch (e) { status[f.id] = 'fail: ' + e.message; console.log('feed FAIL', f.name, e.message); }
  });
  // keep earlier items from any feed that failed this time; drop stale items from feeds that worked
  const byId = new Map(); old.items.forEach((a) => byId.set(a.id, a)); fresh.forEach((a) => byId.set(a.id, a));
  const okSources = new Set(FEEDS.filter((f) => status[f.id] === 'ok').map((f) => f.name));
  let items = [...byId.values()].filter((a) => !okSources.has(a.source) || fresh.some((x) => x.id === a.id) || Date.now() - a.date < 30 * 864e5);
  items.sort((a, b) => b.date - a.date); items = items.slice(0, 250);
  write('feeds.json', { updated: now, items, status }); manifest.feeds = { updated: now, items: items.length, feeds_ok: Object.values(status).filter((v) => v === 'ok').length, of: FEEDS.length };
  console.log('feeds', manifest.feeds);
}

async function doShops() {
  const old = readOld('shops.json', { items: [], status: {} }); const status = {}, fresh = [];
  await pool(STORES.filter((s) => s.site), 4, async (s) => {
    const origin = new URL(s.site).origin; let got = null, why = '';
    try { /* Shopify catalog */
      const d = await jget(origin + '/products.json?limit=100'); const ps = (d.products || []).filter((p) => p.variants && p.variants.length);
      if (ps.length) got = ps.map((p) => { const v = p.variants[0] || {}; return { title: p.title, price: v.price, img: (p.images && p.images[0] && p.images[0].src) || '', url: origin + '/products/' + p.handle, store: s.id, type: p.product_type || '' }; });
    } catch (e) { why = e.message; }
    if (!got) { try { /* WooCommerce public store API */
      const d = await jget(origin + '/wp-json/wc/store/v1/products?per_page=40'); const ps = Array.isArray(d) ? d : [];
      if (ps.length) got = ps.map((p) => { const mu = (p.prices && p.prices.currency_minor_unit) != null ? p.prices.currency_minor_unit : 2; const pr = p.prices && p.prices.price ? (+p.prices.price / Math.pow(10, mu)).toFixed(mu) : ''; return { title: String(p.name || '').replace(/&amp;/g, '&').replace(/&#8217;/g, '’').replace(/&#8211;/g, '–'), price: pr, img: (p.images && p.images[0] && p.images[0].src) || '', url: p.permalink, store: s.id, type: (p.categories && p.categories[0] && p.categories[0].name) || '' }; }).filter((x) => x.title && x.url);
    } catch (e) { why = why || e.message; } }
    if (got && got.length) { got.forEach((x) => fresh.push(x)); status[s.id] = 'ok'; } else { status[s.id] = 'fail: ' + (why || 'no catalog'); if (s.kind === 'shopify') console.log('shop FAIL', s.name, why); }
  });
  const items = fresh.concat(old.items.filter((p) => status[p.store] !== 'ok' && STORES.some((s) => s.id === p.store)));
  write('shops.json', { updated: now, items, status }); manifest.shops = { updated: now, products: items.length, stores_ok: Object.values(status).filter((v) => v === 'ok').length };
  console.log('shops', manifest.shops);
}

async function doReadings() {
  const RAPI = 'https://cpbjr.github.io/catholic-readings-api/readings'; const old = readOld('readings.json', { days: {} }); const days = {};
  const keep = []; for (let i = -3; i <= 21; i++) keep.push(new Date(Date.now() + i * 864e5).toISOString().slice(0, 10));
  await pool(keep, 3, async (k) => {
    try { days[k] = await jget(RAPI + '/' + k.slice(0, 4) + '/' + k.slice(5) + '.json', 2); }
    catch (e) { if (old.days && old.days[k]) days[k] = old.days[k]; }
  });
  if (!Object.keys(days).length) { console.log('readings: nothing fetched, keeping old'); return; }
  write('readings.json', { updated: now, days }); manifest.readings = { updated: now, days: Object.keys(days).length }; console.log('readings', manifest.readings);
}

async function doTlm() {
  // Traditional (1962) Mass propers from Missale Meum (MIT, texts from the open-source Divinum Officium project), saved per day
  const dir = path.join(out, 'tlm'); fs.mkdirSync(dir, { recursive: true }); let ok = 0, bad = 0;
  const days = []; for (let i = -2; i <= 35; i++) days.push(new Date(Date.now() + i * 864e5).toISOString().slice(0, 10));
  await pool(days, 2, async (k) => {
    const f = path.join(dir, k + '.json'); if (fs.existsSync(f) && fs.statSync(f).size > 500 && k > days[3]) { ok++; return; }
    try { const t = await get('https://www.missalemeum.com/en/api/v5/proper/' + k, 3); const j = JSON.parse(t); if (!Array.isArray(j) || !j.length) throw new Error('empty'); fs.writeFileSync(f, t); ok++; }
    catch (e) { bad++; if (bad < 3) console.log('tlm FAIL', k, e.message); }
  });
  for (const f of fs.readdirSync(dir)) { const m = f.match(/^(\d{4}-\d\d-\d\d)\.(json|html)$/); if (m && Date.parse(m[1]) < Date.now() - 10 * 864e5) fs.unlinkSync(path.join(dir, f)); }
  manifest.tlm = { updated: now, days: ok, failed: bad }; console.log('tlm', manifest.tlm);
}

async function doBible() {
  const dir = path.join(out, 'bible', 'drb'); fs.mkdirSync(dir, { recursive: true });
  const missing = DRB_BOOKS.filter((b) => !fs.existsSync(path.join(dir, b.id + '.json')));
  if (!missing.length) { console.log('bible: all books already present'); return; }
  const HAO = 'https://bible.helloao.org/api';
  let tid = null, books = [];
  try {
    const tr = await jget(HAO + '/available_translations.json'); const list = tr.translations || tr;
    const t = list.find((x) => /douay|rheims/i.test([x.englishName, x.name].join(' '))) || list.find((x) => /(^|[^a-z])(dra|drv)([^a-z]|$)/i.test(x.id));
    if (t) { tid = t.id; books = (await jget(HAO + '/' + tid + '/books.json')).books || []; }
  } catch (e) { console.log('bible: helloao list failed', e.message); }
  const find = (b) => { const names = [b.name].concat(DRB_ALIAS[b.id] || []).map(normName); return books.find((x) => { const n = [normName(x.commonName || ''), normName(x.name || ''), String(x.id || '').toLowerCase()]; return names.some((m) => n.includes(HAO_ALIAS[m] || m)); }); };
  const flat = (c) => c == null ? '' : typeof c === 'string' ? c : Array.isArray(c) ? c.map(flat).join('') : typeof c === 'object' ? (c.text || (c.content ? flat(c.content) : '')) : '';
  let done = 0; const failed = [];
  for (const b of missing) {
    const hb = tid && find(b); let chapters = [];
    try {
      if (hb) {
        const n = hb.numberOfChapters || 0; const cs = new Array(n).fill(null);
        await pool(Array.from({ length: n }, (_, i) => i + 1), 5, async (ch) => {
          const d = await jget(HAO + '/' + tid + '/' + encodeURIComponent(hb.id) + '/' + ch + '.json'); const vs = [];
          ((d.chapter && d.chapter.content) || d.content || []).forEach((c) => { if (c.type === 'verse') vs.push({ n: c.number, t: text(flat(c.content)) }); });
          cs[ch - 1] = vs;
        }).catch(() => {});
        chapters = cs;
      }
      if (!chapters.length || chapters.some((c) => !c || !c.length)) { // fallback: thedouayrheims.com
        chapters = []; let miss = 0;
        for (let ch = 1; ch <= 151 && miss < 2; ch++) {
          try { const d = await jget('https://thedouayrheims.com/api/chapter/' + b.id + '/' + ch, 2); const vs = (d.verses || []).map((v) => ({ n: v.verse, t: text(v.text || '') })); if (vs.length) { chapters.push(vs); miss = 0; } else miss++; } catch (e) { miss++; }
        }
      }
      if (!chapters.length || chapters.some((c) => !c || !c.length)) throw new Error('incomplete');
      write('bible/drb/' + b.id + '.json', { book: b.id, name: b.name, source: 'Douay-Rheims (Challoner revision), public domain', chapters }); done++;
    } catch (e) { failed.push(b.id); console.log('bible FAIL', b.id, e.message); }
  }
  manifest.bible = { updated: now, books_written_this_run: done, still_missing: failed }; console.log('bible', manifest.bible);
}

async function doCatechism() {
  const ids = { bal1: 14551, bal2: 14552, bal3: 14553 }; const res = {};
  for (const [id, g] of Object.entries(ids)) {
    const f = path.join(out, 'catechism', id + '.txt'); if (fs.existsSync(f) && fs.statSync(f).size > 5000) { res[id] = 'present'; continue; }
    try { const t = await get('https://www.gutenberg.org/cache/epub/' + g + '/pg' + g + '.txt'); if (t.length < 5000) throw new Error('too short'); write('catechism/' + id + '.txt', t); res[id] = 'ok'; } catch (e) { res[id] = 'fail: ' + e.message; console.log('catechism FAIL', id, e.message); }
  }
  manifest.catechism = { updated: now, files: res }; console.log('catechism', res);
}

const BYZ_ICS = 'https://byzantineoutreachofacadiana-art.github.io/liturgy-music/calendar/church-year.ics';
async function doByzCal() {
  const { parseIcs } = require('./src/books.js'); const old = readOld('byz-calendar.json');
  try {
    const p = parseIcs(await get(BYZ_ICS)); if (p.count < 30) throw new Error('only ' + p.count + ' events parsed');
    write('byz-calendar.json', { source: BYZ_ICS, updated: now, days: p.days }); manifest.byzcal = { updated: now, events: p.count }; console.log('byzcal', p.count);
  } catch (e) { console.log('byzcal FAIL', e.message); manifest.byzcal = { lastError: String(e.message || e), kept: !!old }; }
}
const CATDOCS = { trent: 'https://fordham.edu/Halsall/mod/romancat.asp', pius: 'https://www.ewtn.com/catholicism/library/catechism-of-st-pius-x-1286', comp: 'https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html' };
async function doCatDocs() {
  const { parseCatDoc } = require('./src/books.js'); const res = {};
  for (const [id, url] of Object.entries(CATDOCS)) {
    try {
      const txt = await get(url);
      const p = parseCatDoc(txt); const chars = p.sections.reduce((n, x) => n + x.t.length, 0);
      if (p.sections.length < 3 || chars < 20000) throw new Error('parsed too little: ' + p.sections.length + ' sections, ' + chars + ' chars');
      write('catechism/' + id + '.json', { id, source: url, updated: now, sections: p.sections }); res[id] = { ok: true, sections: p.sections.length, chars };
    } catch (e) { res[id] = { ok: false, error: String(e.message || e) }; console.log('catdocs FAIL', id, e.message); }
    await sleep(800);
  }
  manifest.catdocs = { updated: now, files: res }; console.log('catdocs', res);
}

// Fetches one page and reports precisely what happened, so a failure can be diagnosed from the Action log / manifest.json
async function getDiag(url) {
  const heads = [UA, { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', accept: 'text/html,application/xhtml+xml' }];
  let last;
  for (const h of heads) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
    try {
      const r = await fetch(url, { signal: c.signal, headers: h, redirect: 'follow' }); const text = await r.text();
      if (!r.ok) { last = { kind: 'http', status: r.status, message: 'HTTP ' + r.status + ' from ' + url, sample: text.slice(0, 160) }; continue; }
      if (text.length < 2000 || !/<html|<table|<tr/i.test(text)) { last = { kind: 'invalid-response', status: r.status, message: 'unexpected body (' + text.length + ' bytes)', sample: text.slice(0, 160) }; continue; }
      return { ok: true, text, status: r.status };
    } catch (e) { last = { kind: e.name === 'AbortError' ? 'timeout' : 'network', message: (e.cause && e.cause.code) || e.message }; } finally { clearTimeout(t); }
  }
  return Object.assign({ ok: false }, last);
}
async function doFeSaints() {
  const { parseSanctoral, parseCustoms, customsIndexLinks } = require('./src/books.js'); const status = { sanctoral: null, customs: null };
  let items = [];
  const sa = await getDiag('https://www.fisheaters.com/sanctoral.html');
  if (!sa.ok) { status.sanctoral = { error: sa.kind, detail: sa.message, sample: sa.sample }; console.log('fe-saints sanctoral FAILED:', JSON.stringify(status.sanctoral)); }
  else { const p = parseSanctoral(sa.text); status.sanctoral = { rows: p.length, bytes: sa.text.length }; if (p.length < 25) { status.sanctoral.error = 'parser'; status.sanctoral.sample = sa.text.replace(/\s+/g, ' ').slice(0, 300); console.log('fe-saints sanctoral PARSER found only', p.length, 'rows'); } else items = items.concat(p); }
  const cu = await getDiag('https://www.fisheaters.com/customs.html');
  if (!cu.ok) { status.customs = { error: cu.kind, detail: cu.message, sample: cu.sample }; console.log('fe-saints customs FAILED:', JSON.stringify(status.customs)); }
  else { let p = parseCustoms(cu.text, 'https://www.fisheaters.com/'); status.customs = { rows: p.length, bytes: cu.text.length };
    const idx = customsIndexLinks(cu.text, 'https://www.fisheaters.com/').filter((u) => !/\/customs\.html$/.test(u)).slice(0, 40); status.customs.seasonPages = 0; // season pages such as customschristmas.html list the individual feasts
    for (const u of idx) { const r = await getDiag(u); if (!r.ok) continue; status.customs.seasonPages++; parseCustoms(r.text, u).forEach((x) => { if (!p.some((y) => y.href === x.href)) p.push(x); }); await sleep(process.env.FAST ? 1 : 600); }
    status.customs.rows = p.length; if (p.length < 3) { status.customs.error = 'parser'; status.customs.sample = cu.text.replace(/\s+/g, ' ').slice(0, 300); console.log('fe-saints customs PARSER found only', p.length, 'rows'); } else items = items.concat(p); }
  manifest.feSaints = Object.assign({ updated: now, items: items.length }, { status });
  if (items.length < 25) throw new Error('saints snapshot not written: ' + JSON.stringify(status)); // previous data/fe-saints.json is kept
  const toks = (s) => s.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/\b(st|ss|sts|saint|saints|feast|of|the|our|lord|and|bl|blessed|pope|bishop|martyr|martyrs|virgin|confessor|doctor|apostle|abbot|priest|king|queen|widow|deacon|holy|day|octave|com|class)\b\.?/g, ' ').split(/[^a-z]+/).filter((w) => w.length > 2);
  const linked = items.filter((x) => x.href);
  items.forEach((x) => { if (x.href) return; const t = toks(x.name.split(/[,/]/)[0]); if (!t.length) return; const hit = linked.find((y) => { const u = toks(y.name); return t.every((w) => u.includes(w)); }); if (hit) x.href = hit.href; });
  const seen = new Set(), seenHref = new Set(); items = items.filter((x) => { const k = x.name.toLowerCase(); if (seen.has(k) || (x.href && seenHref.has(x.href))) return false; seen.add(k); if (x.href) seenHref.add(x.href); return true; });
  write('fe-saints.json', { updated: now, sources: ['https://www.fisheaters.com/sanctoral.html', 'https://www.fisheaters.com/customs.html'], items }); manifest.feSaints.items = items.length; console.log('fe-saints written:', items.length, 'entries', JSON.stringify(status));
}
// Eucharistic miracles (miracolieucaristici.org): metadata + original links only, never the article text or the photos.
const MIR_LIST = 'https://www.miracolieucaristici.org/en/Liste/list.html', MIR_GAL = 'https://www.miracolieucaristici.org/galleria/en/galleria.html';
const POSTER_SLUGS = ['argentina','austria','belgio','colombia','croazia','egitto','francia','germania','india','isole_della_martinica','isole_della_reunion','italia','messico','olanda','peru','polonia','portogallo','spagna','svizzera','venezuela','comunioni_prodigiose','santi','madonna','mappa_dei_miracoli','presentazione_della_mostra'];
async function doMiracles() {
  const { parseMiracles } = require('./src/books.js'); const old = readOld('miracles.json', null); const status = {};
  const r = await getDiag(MIR_LIST);
  if (!r.ok) { status.error = r.kind; status.detail = r.message; status.sample = r.sample; manifest.miracles = Object.assign({}, manifest.miracles, { lastAttempt: now, lastError: status, kept: old ? old.items.length : 0 }); console.log('miracles FAILED (' + r.kind + '):', r.message, '— previous snapshot kept'); throw new Error('miracles list not fetched: ' + r.kind + ' ' + r.message); }
  let d; try { d = parseMiracles(r.text, MIR_LIST); } catch (e) { d = { items: [], panels: [], mode: 'crashed' }; status.parserError = e.message; }
  const items = d.items.filter((x) => /^https:\/\/www\.miracolieucaristici\.org\//.test(x.u)); status.parsed = items.length; status.mode = d.mode; status.bytes = r.text.length;
  const sections = new Set(items.map((x) => x.s)); status.sections = sections.size;
  let why = ''; if (items.length < 20) why = 'parser found only ' + items.length + ' miracles'; else if (old && old.items && items.length < old.items.length * 0.6) why = 'only ' + items.length + ' miracles against ' + old.items.length + ' in the saved snapshot (the page layout probably changed)';
  if (why) { status.error = 'parser'; status.detail = why; status.sample = r.text.replace(/\s+/g, ' ').slice(0, 300); manifest.miracles = Object.assign({}, manifest.miracles, { lastAttempt: now, lastError: status, kept: old ? old.items.length : 0 }); console.log('miracles PARSER problem:', why, '— previous snapshot kept'); throw new Error('miracles snapshot not written: ' + why); }
  write('miracles.json', { updated: now, source: MIR_LIST, parserMode: d.mode, items, panels: d.panels });
  manifest.miracles = { updated: now, items: items.length, sections: sections.size, panels: d.panels.length, parserMode: d.mode }; console.log('miracles written:', items.length, 'items,', sections.size, 'sections, mode', d.mode);
}
async function doPosters() {
  const { parseGallery } = require('./src/books.js'); const old = readOld('miracle-posters.json', null); const status = {};
  const root = await getDiag(MIR_GAL);
  if (!root.ok) { manifest.posters = Object.assign({}, manifest.posters, { lastAttempt: now, lastError: { error: root.kind, detail: root.message } }); throw new Error('poster gallery not fetched: ' + root.kind + ' ' + root.message); }
  const g = parseGallery(root.text, MIR_GAL); const labels = {}; g.cats.forEach((c) => { labels[c.slug] = c.label; });
  const slugs = [...new Set(g.cats.map((c) => c.slug).concat(POSTER_SLUGS))];
  const cats = []; let withImgs = 0, failed = 0;
  for (const slug of slugs) {
    const u = MIR_GAL + '?wh=' + encodeURIComponent(slug); const p = await getDiag(u); await sleep(process.env.FAST ? 1 : 500);
    if (!p.ok) { failed++; status[slug] = p.kind; cats.push({ slug, label: labels[slug] || slug, url: u, items: [] }); continue; }
    const pg2 = parseGallery(p.text, MIR_GAL); if (pg2.imgs.length) withImgs++;
    cats.push({ slug, label: labels[slug] || (pg2.cats.find((c) => c.slug === slug) || {}).label || slug, url: u, items: pg2.imgs.map((x) => ({ cap: x.cap, th: x.th, full: x.full })) });
  }
  if (failed > slugs.length / 2) { manifest.posters = Object.assign({}, manifest.posters, { lastAttempt: now, lastError: { error: 'many-pages-failed', failed, of: slugs.length, status } }); throw new Error('poster index not written: ' + failed + ' of ' + slugs.length + ' category pages failed'); }
  if (g.cats.length < 5 && !withImgs) { manifest.posters = Object.assign({}, manifest.posters, { lastAttempt: now, lastError: { error: 'parser', detail: 'no categories or pictures found', sample: root.text.replace(/\s+/g, ' ').slice(0, 300) } }); throw new Error('poster index not written: gallery page structure not recognised'); }
  write('miracle-posters.json', { updated: now, gallery: MIR_GAL, note: 'Original image addresses only; pictures stay on miracolieucaristici.org', categories: cats });
  manifest.posters = { updated: now, categories: cats.length, categories_with_pictures: withImgs, failed_pages: failed }; console.log('posters written:', cats.length, 'categories,', withImgs, 'with pictures listed');
}
async function doMlSaints() {
  const { parseMlSaints } = require('./src/books.js'); const old = readOld('ml-saints.json', null); const U = 'https://mycatholic.life/saints/';
  const r = await getDiag(U);
  if (!r.ok) { manifest.mlSaints = Object.assign({}, manifest.mlSaints, { lastAttempt: now, lastError: { error: r.kind, detail: r.message, sample: r.sample } }); throw new Error('mycatholic.life saints not fetched: ' + r.kind + ' ' + r.message); }
  const items = parseMlSaints(r.text, U);
  if (items.length < 60 || (old && old.items && items.length < old.items.length * 0.6)) { manifest.mlSaints = Object.assign({}, manifest.mlSaints, { lastAttempt: now, lastError: { error: 'parser', found: items.length, sample: r.text.replace(/\s+/g, ' ').slice(0, 300) } }); throw new Error('mycatholic.life snapshot not written: only ' + items.length + ' entries'); }
  write('ml-saints.json', { updated: now, source: U, items }); manifest.mlSaints = { updated: now, items: items.length, full: items.filter((x) => x.full).length }; console.log('ml-saints written:', items.length, 'entries');
}
// FishEaters saints database: calendar facts (rank, colour, Mass), feast-customs pages, apostles/Holy Helpers facts (symbols, relics, patronage) joined per saint.
async function doFeDb() {
  const B = require('./src/books.js'); const old = readOld('fe-saints-db.json', null); const st = {}; const FE = 'https://www.fisheaters.com/';
  const fail = (why) => { manifest.feDb = Object.assign({}, manifest.feDb, { lastAttempt: now, lastError: Object.assign({ why }, st), kept: old ? old.count : 0 }); console.log('fe-saints-db FAILED:', why, '— previous database kept'); throw new Error('fe-saints-db not written: ' + why); };
  const sa = await getDiag(FE + 'sanctoral.html'); if (!sa.ok) { st.sanctoral = { error: sa.kind, detail: sa.message }; fail('sanctoral page not fetched (' + sa.kind + ')'); }
  const rows = B.parseSanctoralFull(sa.text); st.sanctoral = { rows: rows.length, bytes: sa.text.length }; if (rows.length < 100) { st.sanctoral.sample = sa.text.replace(/\s+/g, ' ').slice(0, 300); fail('sanctoral parser found only ' + rows.length + ' rows'); }
  let entries = []; const add = (o) => { o.core = B.saintCore(o.name); o.pages = o.pages || []; o.src = o.src || []; entries.push(o); return o; };
  rows.forEach((r) => r.name.split(/\s*\/\s*/).filter((n) => n.length > 2).forEach((n) => add({ name: n, date: r.date, key: r.key, rank: r.rank, color: r.color, mass: r.mass, src: ['sanctoral'] })));
  const find = (name, key) => { const c = B.saintCore(name); if (!c.length) return null; const cand = entries.filter((e) => e.core.length && (c.every((w) => e.core.includes(w)) || e.core.every((w) => c.includes(w)))); return (key && cand.find((e) => e.key === key)) || (!key ? cand[0] : (c.length >= 2 ? cand[0] : null)) || null; };
  const fix = (f) => ({ symbols: f.symbol, relics: f.relic, patronage: f.patronage, feast: f.feast, aka: f.aka, invoked: f.invoked });
  const attach = (e, f, tag) => { Object.entries(fix(f)).forEach(([k, v]) => { if (v && !e[k]) e[k] = v; }); if (!e.src.includes(tag)) e.src.push(tag); };
  // feast-customs pages (from the fe-saints job)
  const fe = readOld('fe-saints.json', { items: [] }); let linked = 0, added = 0;
  fe.items.filter((x) => x.href).forEach((x) => { const key = B.mdKeyOf(x.date); let e = find(x.name, key); if (!e) { e = add({ name: x.name.replace(/^(Feast of|The Feast of)\s+/i, ''), date: x.date || '', key, src: ['customs'] }); added++; } if (!e.pages.some((p) => p.u === x.href)) e.pages.push({ t: 'Feast customs & traditions', u: x.href }); if (!e.src.includes('customs')) e.src.push('customs'); linked++; });
  st.customs = { linked, added };
  // apostles + Holy Helpers
  let factRows = 0; for (const [u, tag] of [[FE + 'lists.html', 'lists'], [FE + '14holyhelpers.html', 'holy-helpers']]) { const r = await getDiag(u); if (!r.ok) { st[tag] = { error: r.kind, detail: r.message }; continue; } const fs = B.parseFacts(r.text); st[tag] = { facts: fs.length }; fs.forEach((f) => { const key = B.mdKeyOf(f.feast || f.date); let e = find(f.name, key) || find(f.name, 0); if (!e) { e = add({ name: f.name, date: f.date || '', key, src: [] }); } attach(e, f, tag); factRows++; }); await sleep(process.env.FAST ? 1 : 500); }
  // each saint's own page: only the short labelled facts
  const urls = [...new Set(entries.flatMap((e) => e.pages.map((p) => p.u)))].slice(0, 140); let pg = 0, pgFail = 0;
  for (const u of urls) { const r = await getDiag(u); await sleep(process.env.FAST ? 1 : 500); if (!r.ok) { pgFail++; continue; } pg++; const f = B.parseFactsPage(r.text); if (!Object.keys(f).length) continue; entries.filter((e) => e.pages.some((p) => p.u === u)).slice(0, 2).forEach((e) => attach(e, f, 'page')); }
  st.pages = { fetched: pg, failed: pgFail, of: urls.length };
  const items = entries.map((e, i) => { const o = { id: i + 1, name: e.name, date: e.date, key: e.key || 0 }; ['rank', 'color', 'mass', 'symbols', 'relics', 'patronage', 'feast', 'aka', 'invoked'].forEach((k) => { if (e[k]) o[k] = e[k]; }); if (e.pages.length) o.pages = e.pages; o.src = e.src; return o; });
  if (old && old.items && items.length < old.items.length * 0.6) fail('only ' + items.length + ' saints against ' + old.items.length + ' in the saved database');
  write('fe-saints-db.json', { updated: now, count: items.length, sources: [FE + 'sanctoral.html', FE + 'customs.html', FE + 'lists.html', FE + '14holyhelpers.html'], items });
  manifest.feDb = { updated: now, count: items.length, withPages: items.filter((x) => x.pages).length, withPatronage: items.filter((x) => x.patronage).length, status: st }; console.log('fe-saints-db written:', items.length, 'saints,', manifest.feDb.withPages, 'with pages,', manifest.feDb.withPatronage, 'with patronage', JSON.stringify(st));
}
async function doBooks() {
  const { parseLibrary } = require('./src/books.js');
  const html = await get('https://www.fisheaters.com/catholiclibrary.html');
  const items = parseLibrary(html, 'https://www.fisheaters.com/');
  if (items.length < 20) throw new Error('library page changed: only ' + items.length + ' links found');
  write('books.json', { updated: now, source: 'https://www.fisheaters.com/catholiclibrary.html', items }); manifest.books = { updated: now, items: items.length }; console.log('books', manifest.books);
}

// Catholic Hub: the page links listed in each site's own sitemap (links only, no page text).
async function doSitemaps() {
  const hub = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/hub.json'), 'utf8'));
  const old = readOld('hub-sitemaps.json', { sites: {} }), sites = Object.assign({}, old.sites), started = Date.now();
  const locs = (x) => (x.match(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi) || []).map((m) => m.replace(/<\/?loc>/gi, '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').trim()).filter(Boolean);
  const list = []; const seenHost = new Set();
  for (const e of hub) { if (!e[1]) continue; let h; try { h = host(e[1]); } catch (x) { continue; } if (seenHost.has(h)) continue; seenHost.add(h); list.push({ h, origin: new URL(e[1]).origin }); }
  await pool(list, 6, async ({ h, origin }) => {
    if (Date.now() - started > 12 * 60 * 1000) return;
    try {
      const cands = [];
      try { const rb = await get(origin + '/robots.txt', 1); (rb.match(/^\s*sitemap:\s*(\S+)/gim) || []).forEach((l) => cands.push(l.replace(/^\s*sitemap:\s*/i, '').trim())); } catch (e) {}
      ['/sitemap.xml', '/sitemap_index.xml', '/wp-sitemap.xml', '/sitemap-index.xml'].forEach((p) => cands.push(origin + p));
      let used = '', urls = [];
      for (const c of [...new Set(cands)].slice(0, 6)) {
        let x; try { x = await get(c, 1); } catch (e) { continue; }
        if (!/<(urlset|sitemapindex)/i.test(x)) continue;
        used = c;
        if (/<sitemapindex/i.test(x)) {
          const kids = locs(x).filter((k) => !/image|video|news|author|tag|category|taxonomy/i.test(k)).slice(0, 4);
          for (const k of kids) { try { urls = urls.concat(locs(await get(k, 1))); } catch (e) {} if (urls.length > 3000) break; }
        } else urls = locs(x);
        if (urls.length) break;
      }
      urls = [...new Set(urls)].filter((u) => { try { return host(u) === h; } catch (e) { return false; } });
      if (!urls.length) { if (!sites[h]) sites[h] = { none: true }; return; }
      const rel = urls.map((u) => { const x = new URL(u); return (x.pathname + x.search).replace(/\/$/, '') || '/'; }).filter((p) => p !== '/');
      rel.sort((a, b) => a.split('/').length - b.split('/').length || a.length - b.length);
      sites[h] = { sitemap: used, total: urls.length, p: rel.slice(0, 80), updated: now };
    } catch (e) { console.log('sitemap', h, e.message); }
  });
  const n = Object.values(sites).filter((x) => x.p).length;
  write('hub-sitemaps.json', { updated: now, sites }); manifest.sitemaps = { updated: now, sites: n }; console.log('sitemaps', manifest.sitemaps);
}

(async () => {
  const jobs = { sitemaps: doSitemaps, byzcal: doByzCal, catdocs: doCatDocs, books: doBooks, fesaints: doFeSaints, fedb: doFeDb, mlsaints: doMlSaints, miracles: doMiracles, posters: doPosters, feeds: doFeeds, shops: doShops, readings: doReadings, tlm: doTlm, bible: doBible, catechism: doCatechism };
  for (const k of only) if (jobs[k]) { try { await jobs[k](); } catch (e) { console.log(k, 'crashed:', e.message); manifest[k] = Object.assign(manifest[k] || {}, { error: e.message }); } }
  write('manifest.json', Object.assign(manifest, { updated: now }));
})();
