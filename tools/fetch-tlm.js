// node tools/fetch-tlm.js <path-to-divinum-officium-clone> [days]
// Divinum Officium's website sits behind a Cloudflare check, so browsers (and CORS helpers) can't read it.
// Its code and texts are open source (MIT: https://github.com/DivinumOfficium/divinum-officium), so on GitHub Actions
// we run its own Mass script locally and save each day's Traditional (1962) Mass as data/tlm/YYYY-MM-DD.html.
// The site shows these first and only falls back to the live website if a day is missing.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const repo = process.argv[2], days = +(process.argv[3] || 30);
if (!repo || !fs.existsSync(path.join(repo, 'web/cgi-bin/missa/missa.pl'))) { console.log('usage: node tools/fetch-tlm.js <divinum-officium clone> [days]'); process.exit(0); }
const cwd = path.join(repo, 'web/cgi-bin/missa'), out = path.join(__dirname, '..', 'data', 'tlm'); fs.mkdirSync(out, { recursive: true });
const day = (i) => new Date(Date.now() + i * 864e5);
let ok = 0, bad = 0;
for (let i = -2; i <= days; i++) {
  const d = day(i), iso = d.toISOString().slice(0, 10), us = iso.slice(5) + '-' + iso.slice(0, 4);
  const f = path.join(out, iso + '.html'); if (i > 3 && fs.existsSync(f) && fs.statSync(f).size > 2000) { ok++; continue; }
  const q = 'date=' + us + '&lang1=Latin&lang2=English&version=Rubrics%201960%20-%201960&votive=&command=&caller=&browsertime=0&expandnum=&popup=&popuplang=&searchvalue=&officium=missa.pl';
  const r = spawnSync('perl', ['-I..', 'missa.pl'], { cwd, env: Object.assign({}, process.env, { QUERY_STRING: q, REQUEST_METHOD: 'GET', SERVER_NAME: 'localhost', SCRIPT_NAME: '/cgi-bin/missa/missa.pl' }), encoding: 'utf8', timeout: 60000, maxBuffer: 20e6 });
  let html = (r.stdout || ''); const k = html.search(/<html|<!doctype/i); if (k > 0) html = html.slice(k);
  html = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<form[\s\S]*?<\/form>/gi, '');
  if (html.length > 3000 && /Evangelium|Introitus/i.test(html)) { fs.writeFileSync(f, html); ok++; } else { bad++; if (bad < 3) console.log('TLM failed for', iso, (r.stderr || '').slice(0, 300)); }
}
for (const f of fs.readdirSync(out)) { const m = f.match(/^(\d{4}-\d\d-\d\d)\.html$/); if (m && Date.parse(m[1]) < Date.now() - 10 * 864e5) fs.unlinkSync(path.join(out, f)); }
console.log('tlm days saved:', ok, 'failed:', bad);
