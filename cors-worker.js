// ============================================================================
// St. Anthony's helper — WORKER VERSION: 2026-12-30-v7
// Open  https://YOUR-NAME.workers.dev/?version  in a browser to see which version is really deployed.
// If it doesn't say the version above, the Worker is out of date: paste this whole file again and press Deploy.
// Changes:
//   v6 (2026-12-27)  fordham.edu and ewtn.com allowed (Trent and Pius X catechisms)
//   v5 (2026-12-26)  mycatholic.life allowed; ?version check; version sent in every response (x-worker-version)
//   v4               keepthefaith.org, updateparishdata.org, podcast feeds (libsyn, anchor.fm, subsplash, wdtprs), catholicvote.org, reverentcatholicmass.com, miracolieucaristici.org
//   v1-v3            fisheaters.com, newadvent.org and the other library / shop / news hosts
// ============================================================================
const WORKER_VERSION = '2026-12-30-v7';
// Optional, free "helper" for sites that block other websites from reading them (CORS).
// Deploy: Cloudflare dashboard → Workers & Pages → Create → paste this → Deploy.
// Then put its address in config.json ("helper": "https://YOUR-NAME.workers.dev/?url=%s") — it then works for every visitor.
// It only fetches the hosts listed below, only GET, and only from your own site (set ORIGIN).
// Every address your site is served from (add more here if you add a domain):
const ORIGINS = ['https://sirtacooooo.github.io', 'https://sancti-antonii.com', 'https://www.sancti-antonii.com', 'https://saint-anthonys-search.com', 'https://www.saint-anthonys-search.com'];
const ALLOW = /(^|\.)(mycatholic\.life|keepthefaith\.org|updateparishdata\.org|podcasts\.subsplash\.com|anchor\.fm|rss\.libsyn\.com|catholicvote\.org|podcast\.wdtprs\.com|reverentcatholicmass\.com|miracolieucaristici\.org|abundantlyyours\.org|aleteia\.org|almondrodtoys\.com|apostolate-for-family-consecration-inc\.square\.site|aquinasandmore\.com|ascensionpress\.com|avemariapress\.com|beaheart\.com|bible\.helloao\.org|blackmonkrosaries\.com|catholicbookpublishing\.com|catholiccompany\.com|catholicexchange\.com|catholicfaithstore\.com|catholicfamilycatalog\.com|catholicfamilycrate\.com|catholicgentleman\.com|catholicgiftsandmore\.com|catholicicing\.com|catholicsaintmedals\.com|catholicshop\.com|catholicsupply\.com|catholictothemax\.com|catholicworldreport\.com|crisismagazine\.com|divinumofficium\.com|ewtnreligiouscatalogue\.com|fisheaters\.com|fordham\.edu|ewtn\.com|ghirelli\.com|gloriapatri\.com|gloryandshine\.com|guadaluperoastery\.com|gutenberg\.org|houseofjoppa\.com|icons\.duckduckgo\.com|ignatius\.com|justloveprints\.com|liguori\.org|lilyandlamb\.com|littleroseshop\.com|marianland\.com|missalemeum\.com|mycatholicstore\.com|myshopify\.com|mysticmonkcoffee\.com|nationalshrineshops\.com|newadvent\.org|osv\.com|pauline\.org|peonyandjune\.com|prayinglatin\.com|proudcatholiccompany\.com|ruggedrosaries\.com|scborromeo\.org|sevenweekscoffee\.com|shop\.catholic\.com|shop\.fullycatholic\.com|sockreligious\.com|sophiainstitute\.com|store\.catholicgentleman\.com|stores\.odbgifts\.com|strangenotions\.com|tanbooks\.com|thedouayrheims\.com|vatican\.va|wdtprs\.com|wherepeteris\.com)$/i;
export default {
  async fetch(req) {
    const ORIGIN = ORIGINS.includes(req.headers.get('origin')) ? req.headers.get('origin') : ORIGINS[0];
    if (new URL(req.url).searchParams.has('version')) return new Response("St. Anthony's helper, version " + WORKER_VERSION + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': ORIGIN, 'x-worker-version': WORKER_VERSION } });
    const cors = { 'access-control-allow-origin': ORIGIN, 'vary': 'origin', 'x-worker-version': WORKER_VERSION };
    const o = req.headers.get('origin'); if (o && !ORIGINS.includes(o)) return new Response('forbidden', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'access-control-allow-methods': 'GET', 'access-control-allow-headers': 'range' } });
    if (req.method !== 'GET') return new Response('GET only', { status: 405, headers: cors });
    const target = new URL(req.url).searchParams.get('url'); let u; try { u = new URL(target); } catch (e) { return new Response('bad url (helper version ' + WORKER_VERSION + ')', { status: 400, headers: cors }); }
    if (u.protocol !== 'https:') return new Response('https only', { status: 403, headers: cors });
    if (!ALLOW.test(u.hostname)) {
      // Not on the list: only hand back podcast / RSS feeds (XML), so this can't be used as a general proxy.
      const f = await fetch(u, { headers: { 'user-agent': 'StAnthonysCatholicSearch/1.0 (helper)', accept: 'application/rss+xml, application/xml, text/xml' }, redirect: 'follow' });
      const txt = (await f.text()).slice(0, 6000000);
      if (!f.ok || !/^\s*(<\?xml|<rss|<feed)/i.test(txt)) return new Response('host not allowed (helper version ' + WORKER_VERSION + ' does not list ' + u.hostname + ')', { status: 403, headers: cors });
      return new Response(txt, { status: 200, headers: { ...cors, 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=900' } });
    }
    const range = req.headers.get('range');
    const h = { 'user-agent': 'StAnthonysCatholicSearch/1.0 (helper)' }; if (range) h.range = range;
    const r = await fetch(u, range ? { headers: h } : { headers: h, cf: { cacheTtl: 3600, cacheEverything: true } });
    const out = { ...cors, 'content-type': r.headers.get('content-type') || 'text/plain', 'cache-control': 'public, max-age=3600', 'access-control-expose-headers': 'x-worker-version, content-range, accept-ranges, content-length' };
    for (const k of ['content-range', 'accept-ranges', 'content-length']) { const v = r.headers.get(k); if (v) out[k] = v; }
    return new Response(r.body, { status: r.status, headers: out });
  }
};
