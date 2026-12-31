// Writes plain, crawlable pages (/prayers/, /prayers/<id>/) from the prayer text in src/data.js, plus sitemap.xml.
// Run by build.js. The app itself still lives at /#prayers; these pages end with an "Open in the app" button.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), src = path.join(__dirname, 'src');
const SITE = 'https://sancti-antonii.com';
const ctx = { window: {}, document: {}, localStorage: { getItem() { return null; } }, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(src, 'data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(src, 'prayers-extra.js'), 'utf8') + '\n;this.__P=PRAYERS;', ctx);
const P = ctx.__P;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const paras = (s) => String(s).split(/\n{1,}/).map((x) => '<p>' + esc(x) + '</p>').join('\n');
const CSS = 'body{margin:0;background:#faf6ea;color:#2b2118;font:18px/1.6 Georgia,"Times New Roman",serif}main{max-width:720px;margin:0 auto;padding:28px 20px 60px}h1{font-size:2rem;line-height:1.2;margin:.2em 0 .3em}h2{font-size:1.3rem;margin:1.6em 0 .3em}a{color:#8a6a1f}.top{font-size:.95rem;border-bottom:1px solid #c9a24a;padding-bottom:10px;margin-bottom:18px}.btn{display:inline-block;background:#8a6a1f;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;margin:12px 0}.la{font-style:italic;color:#5b4a2a}details{margin:.8em 0}summary{cursor:pointer;color:#8a6a1f}ul.toc{columns:2;padding-left:1.2em}@media(max-width:560px){ul.toc{columns:1}}@media(prefers-color-scheme:dark){body{background:#1b1712;color:#eadfc8}a,summary{color:#d9b25c}.btn{background:#c9a24a;color:#1b1712}.la{color:#cdbb92}}';
const page = (rel, title, desc, body) => {
  const url = SITE + '/' + rel;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '"><link rel="canonical" href="' + url + '"><link rel="icon" href="' + '../'.repeat(rel.split('/').filter(Boolean).length) + 'favicon-64.png"><style>' + CSS + '</style></head><body><main><div class="top"><a href="' + '../'.repeat(rel.split('/').filter(Boolean).length) + '">St. Anthony’s Catholic Search</a> · <a href="' + '../'.repeat(rel.split('/').filter(Boolean).length - 1 || 0) + (rel.split('/').filter(Boolean).length > 1 ? '' : '') + '">' + '</a></div>' + body + '</main></body></html>';
};
const up = (n) => '../'.repeat(n);
const out = (rel, html) => { const f = path.join(root, rel, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const bodyOne = (p, depth) => {
  const first = String(p.en).replace(/\s+/g, ' ').slice(0, 150);
  return '<div class="top"><a href="' + up(depth) + '">St. Anthony’s Catholic Search</a> · <a href="' + up(depth - 1) + '">All prayers</a></div><h1>' + esc(p.t) + '</h1>' + paras(p.en) +
    (p.la ? '<details><summary>Latin</summary><div class="la">' + paras(p.la) + '</div></details>' : '') +
    '<p><a class="btn" href="' + up(depth) + '#prayers">Open in the app</a></p><p><a href="' + up(depth - 1) + '">← All Catholic prayers</a> · <a href="' + up(depth) + 'reach-out/">Contact me</a></p>';
};
let urls = [{ loc: SITE + '/', pr: '1.0', cf: 'daily' }, { loc: SITE + '/prayers/', pr: '0.8', cf: 'monthly' }];
const list = P.map((p) => '<li><a href="' + esc(p.id) + '/">' + esc(p.t) + '</a></li>').join('');
out('prayers', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Catholic Prayers in English and Latin · St. Anthony’s Catholic Search</title><meta name="description" content="Traditional Catholic prayers in English and Latin: the Our Father, Hail Mary, Glory Be, Act of Contrition, litanies and more."><link rel="canonical" href="' + SITE + '/prayers/"><link rel="icon" href="../favicon-64.png"><style>' + CSS + '</style></head><body><main><div class="top"><a href="../">St. Anthony’s Catholic Search</a></div><h1>Catholic Prayers</h1><p>Traditional Catholic prayers in English, with the Latin where there is one. Pick a prayer, or open them all in the app with your own list and settings.</p><p><a class="btn" href="../#prayers">Open in the app</a></p><ul class="toc">' + list + '</ul></main></body></html>');
for (const p of P) {
  const desc = String(p.en).replace(/\s+/g, ' ').slice(0, 155).replace(/\s+\S*$/, '') + '…';
  out('prayers/' + p.id, page('prayers/' + p.id + '/', p.t + ' · Catholic prayer in English and Latin', desc, bodyOne(p, 2)).replace('<div class="top"><a href="../../">St. Anthony’s Catholic Search</a> · <a href="../"></a></div>', ''));
  urls.push({ loc: SITE + '/prayers/' + p.id + '/', pr: '0.7', cf: 'yearly' });
}

// ---- Copies of the app, one per section: /bible/ looks exactly like /#bible. Anything that goes to another section opens the real app at /#section.
const APP = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const SECTIONS = [
  ['calendar', 'calendar', 'Catholic Liturgical Calendar: New Order and Traditional Latin Mass', 'Today’s liturgical color, feast and class for the New Order and the Traditional Latin Mass, with fasting and abstinence days, holy days and a printable calendar.'],
  ['readings', 'readings', 'Daily Catholic Mass Readings', 'Today’s Mass readings and Gospel, with the New Order lectionary and the Traditional Latin Mass propers.'],
  ['bible', 'bible', 'Catholic Bible Online (Douay-Rheims)', 'Read the Catholic Bible online, including the Deuterocanonical books, with search by book, chapter and verse.'],
  ['catechism', 'catechism', 'Catechism: Catechism of the Catholic Church, Trent and Pius X', 'Read and search the Catechism of the Catholic Church, the Roman Catechism (Trent) and the Catechism of St. Pius X.'],
  ['saints', 'saints', 'Saints of the Day and Lives of the Saints', 'Find the saint of the day and search the lives of the saints, with feast days and patronages.'],
  ['shopping', 'shopping', 'Catholic Shops and Gifts', 'A list of Catholic shops and picks: rosaries, books, sacramentals, coffee and gifts.'],
  ['articles', 'articles', 'Catholic Articles and Writers', 'Catholic articles and writers gathered in one place.'],
  ['find-a-church', 'mass', 'Find a Catholic Church and Mass Times', 'Search by ZIP code or city for Catholic churches near you with Mass, confession and adoration times.'],
  ['podcasts', 'podcasts', 'Catholic Podcasts', 'Catholic podcasts and episodes you can listen to in one place.'],
  ['hub', 'hub', 'Catholic Hub: Catholic Websites', 'A directory of Catholic websites, organized by what you are looking for.']
];
const guard = (id) => '<script>window.SA_START="' + id + '";(function(){var N={ccc:"catechism",saint:"saints",prayer:"prayers",latinmass:"mass"};function pg(){var r=decodeURIComponent(location.hash.slice(1)).split(":")[0];return N[r]||r;}function chk(e){if(location.hash&&pg()!==window.SA_START){if(e&&e.stopImmediatePropagation)e.stopImmediatePropagation();location.replace(document.baseURI.split("#")[0]+location.hash);}}chk();addEventListener("hashchange",chk);})();<\/script>';
for (const [dir, id, title, desc] of SECTIONS) {
  let h = APP;
  h = h.replace('<head>', '<head><base href="../">' + guard(id));
  h = h.replace(/<title>[^<]*<\/title>/, '<title>' + esc(title) + ' · St. Anthony’s Catholic Search</title>');
  h = h.replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(desc) + '">');
  h = h.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + SITE + '/' + dir + '/">');
  fs.mkdirSync(path.join(root, dir), { recursive: true }); fs.writeFileSync(path.join(root, dir, 'index.html'), h);
  urls.push({ loc: SITE + '/' + dir + '/', pr: '0.8', cf: 'daily' });
}

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => '  <url><loc>' + u.loc + '</loc><lastmod>' + today + '</lastmod><changefreq>' + u.cf + '</changefreq><priority>' + u.pr + '</priority></url>').join('\n') + '\n</urlset>\n');
console.log('pages: prayers +', P.length, '; sitemap urls', urls.length);
