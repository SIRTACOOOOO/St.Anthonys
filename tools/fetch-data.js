// node tools/fetch-data.js — snapshots article headlines and shop products into data/*.json (server-side, so no browser CORS limits).
// Only titles, links, short excerpts and product listings are stored — never full third-party articles.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'src/data.js'), 'utf8') + '\n;this.FEEDS=FEEDS;this.STORES=STORES;this.SECTIONS=SECTIONS;', ctx);
const { FEEDS, STORES } = ctx; const out = path.join(__dirname, '..', 'data'); fs.mkdirSync(out, { recursive: true });
const get = async (u) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 20000); try { const r = await fetch(u, { signal: c.signal, headers: { 'user-agent': 'StAnthonysCatholicSearch/1.0 (+snapshot)' } }); if (!r.ok) throw new Error(r.status); return await r.text(); } finally { clearTimeout(t); } };
const tag = (x, t) => { const m = x.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>', 'i')); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : ''; };
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#8217;/g, '’').replace(/&#8211;/g, '–').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const host = (u) => new URL(u).hostname.replace(/^www\./, '');
(async () => {
  const items = [];
  await Promise.all(FEEDS.map(async (f) => { try { const x = await get(f.url); (x.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || []).slice(0, 12).forEach((it) => { let link = tag(it, 'link'); const h = it.match(/<link[^>]*href="([^"]+)"/i); if (h) link = h[1]; const title = text(tag(it, 'title')); if (!title || !link) return; items.push({ id: f.id + ':' + link, title, link, date: Date.parse(tag(it, 'pubDate') || tag(it, 'published') || tag(it, 'updated')) || 0, source: f.name, host: host(f.site), excerpt: text(tag(it, 'description') || tag(it, 'summary')).slice(0, 260), content: '', mine: false }); }); console.log('feed ok', f.name); } catch (e) { console.log('feed FAIL', f.name, e.message); } }));
  items.sort((a, b) => b.date - a.date); fs.writeFileSync(path.join(out, 'feeds.json'), JSON.stringify({ updated: new Date().toISOString(), items }));
  const shop = [], status = {};
  await Promise.all(STORES.filter((s) => s.kind === 'shopify').map(async (s) => { try { const d = JSON.parse(await get(s.site + '/products.json?limit=60')); (d.products || []).forEach((p) => { const v = (p.variants || [])[0] || {}; shop.push({ title: p.title, price: v.price, img: (p.images && p.images[0] && p.images[0].src) || '', url: s.site + '/products/' + p.handle, store: s.id, type: p.product_type || '' }); }); status[s.id] = 'ok'; console.log('shop ok', s.name); } catch (e) { status[s.id] = 'fail'; console.log('shop FAIL', s.name, e.message); } }));
  fs.writeFileSync(path.join(out, 'shops.json'), JSON.stringify({ updated: new Date().toISOString(), items: shop, status }));
})();
