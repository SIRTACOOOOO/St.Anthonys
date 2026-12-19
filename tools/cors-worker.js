// Optional, free "helper" for sites that block other websites from reading them (CORS).
// Deploy: Cloudflare dashboard → Workers & Pages → Create → paste this → Deploy.
// Then in the site: Settings → "Your own helper" → https://YOUR-NAME.workers.dev/?url=%s
// It only fetches the hosts listed below, only GET, and only from your own site (set ORIGIN).
const ORIGIN = 'https://sirtacooooo.github.io';
const ALLOW = /(^|\.)(aleteia\.org|aquinasandmore\.com|ascensionpress\.com|beaheart\.com|catholiccompany\.com|catholicexchange\.com|catholicfamilycrate\.com|catholicgentleman\.com|catholicicing\.com|catholicshop\.com|catholicsupply\.com|catholictothemax\.com|catholicworldreport\.com|crisismagazine\.com|divinumofficium\.com|ewtnreligiouscatalogue\.com|fisheaters\.com|guadaluperoastery\.com|gutenberg\.org|houseofjoppa\.com|ignatius\.com|justloveprints\.com|littleroseshop\.com|myshopify\.com|newadvent\.org|proudcatholiccompany\.com|scborromeo\.org|sevenweekscoffee\.com|shop\.catholic\.com|sockreligious\.com|sophiainstitute\.com|strangenotions\.com|tanbooks\.com|thedouayrheims\.com|wdtprs\.com|wherepeteris\.com)$/i;
export default {
  async fetch(req) {
    const cors = { 'access-control-allow-origin': ORIGIN, 'vary': 'origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'access-control-allow-methods': 'GET' } });
    if (req.method !== 'GET') return new Response('GET only', { status: 405, headers: cors });
    const target = new URL(req.url).searchParams.get('url'); let u; try { u = new URL(target); } catch (e) { return new Response('bad url', { status: 400, headers: cors }); }
    if (u.protocol !== 'https:' || !ALLOW.test(u.hostname)) return new Response('host not allowed', { status: 403, headers: cors });
    const r = await fetch(u, { headers: { 'user-agent': 'StAnthonysCatholicSearch/1.0 (helper)' }, cf: { cacheTtl: 3600, cacheEverything: true } });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'content-type': r.headers.get('content-type') || 'text/plain', 'cache-control': 'public, max-age=3600' } });
  }
};
