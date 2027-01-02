// Writes plain pages for the Baltimore Catechism questions: /catechism-questions/ and one page per lesson.
// Reads data/catechism/bal1.txt, bal2.txt, bal3.txt (saved by the "Update data" action). If they are missing it does nothing.
// Run by the Action after fetch-data.js. Usage: node tools/build-catechism.js [--data=DIR] [--out=DIR]
const fs = require('fs'), path = require('path');
const arg = (k, d) => ((process.argv.find((a) => a.startsWith('--' + k + '=')) || '').slice(k.length + 3)) || d;
const root = path.resolve(__dirname, '..'), dataDir = path.resolve(arg('data', path.join(root, 'data'))), outRoot = path.resolve(arg('out', root));
const SITE = 'https://sancti-antonii.com', DIR = 'catechism-questions';
const BOOKS = [['bal1', 'Baltimore Catechism No. 1', 'baltimore-1'], ['bal2', 'Baltimore Catechism No. 2', 'baltimore-2'], ['bal3', 'Baltimore Catechism No. 3', 'baltimore-3']];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function parse(raw) { // same rules as the app (pages1.js parseBaltimore)
  let t = raw.replace(/\r/g, ''); const s = t.search(/\*\*\* ?START OF/i); if (s >= 0) t = t.slice(t.indexOf('\n', s) + 1); const e = t.search(/\*\*\* ?END OF/i); if (e >= 0) t = t.slice(0, e);
  t = t.replace(/(\n[ \t]*LESSON[^\n]*)\n(?:[ \t]*\n)+/g, '$1\n'); // blank lines after a lesson heading
  const items = []; let lesson = ''; const re = /(?:^|\n)[ \t]*(?:(LESSON[^\n]*)|(?:(\d{1,3})\.\s*)?Q\.\s*([\s\S]*?)\n[ \t]*A\.\s*([\s\S]*?))(?=\n[ \t]*(?:\d{1,3}\.\s*)?Q\.|\n[ \t]*LESSON|\n\n\n|$)/g; let m, n = 0;
  while ((m = re.exec(t))) { if (m[1]) { lesson = m[1].replace(/\s+/g, ' ').trim(); continue; } n++; items.push({ n: m[2] || n, lesson, q: m[3].replace(/\s+/g, ' ').trim(), a: m[4].replace(/\s+/g, ' ').trim() }); }
  return items;
}
const nice = (s) => s.toLowerCase().replace(/(^|[\s\-(])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|On|The|And|To|In|For|A|An)\b(?!$)/g, (w, x, i) => i === 0 ? w : w.toLowerCase());
const CSS = 'body{margin:0;background:#faf6ea;color:#2b2118;font:18px/1.65 Georgia,"Times New Roman",serif}.wrap{display:flex;min-height:100vh}nav.side{width:210px;flex:none;background:#efe6cf;border-right:1px solid #c9a24a;padding:18px 14px;box-sizing:border-box}nav.side a{display:block;color:#2b2118;text-decoration:none;padding:7px 10px;border-radius:8px;font-size:.95rem}nav.side a:hover,nav.side a.on{background:rgba(138,106,31,.18)}nav.side .brand{font-weight:bold;color:#8a6a1f;margin:0 0 12px 10px;display:block}main{flex:1;max-width:760px;padding:26px 28px 60px;box-sizing:border-box}h1{font-size:1.9rem;line-height:1.25;margin:.2em 0 .5em}h2{font-size:1.1rem;margin:1.4em 0 .2em}a{color:#8a6a1f}.qa p{margin:.2em 0 0}.pn{display:flex;justify-content:space-between;gap:12px;margin-top:2em}.btn{display:inline-block;background:#8a6a1f;color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px}ul.ls{padding-left:1.2em}@media(max-width:700px){.wrap{display:block}nav.side{width:auto;border-right:0;border-bottom:1px solid #c9a24a;display:flex;flex-wrap:wrap;gap:2px}nav.side .brand{width:100%}main{padding:18px 16px 48px}}@media(prefers-color-scheme:dark){body{background:#1b1712;color:#eadfc8}nav.side{background:#241e16;border-color:#6b5420}nav.side a{color:#eadfc8}a,nav.side .brand{color:#d9b25c}.btn{background:#c9a24a;color:#1b1712}}';
const NAV = [['Home', ''], ['Calendar', '#calendar'], ['Readings', '#readings'], ['Prayers', '#prayers'], ['Bible', '#bible'], ['Catechism', '#catechism'], ['Saints', '#saints'], ['Find a church', '#mass']];
const ld = (x) => '<script type="application/ld+json">' + JSON.stringify(x) + '<\/script>';
function page(rel, title, desc, body, crumbs) {
  const depth = rel.split('/').filter(Boolean).length, up = '../'.repeat(depth), url = SITE + '/' + rel;
  const nav = NAV.map(([n, h]) => '<a href="' + up + h + '">' + n + '</a>').join('') + '<a class="on" href="' + up + DIR + '/">Catechism questions</a>';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + ' · St. Anthony’s Catholic Search</title><meta name="description" content="' + esc(desc) + '"><link rel="canonical" href="' + url + '">' +
    ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: c[1] })) }) +
    '<link rel="icon" href="' + up + 'favicon-48.png" sizes="48x48" type="image/png"><style>' + CSS + '</style></head><body><div class="wrap"><nav class="side"><span class="brand">St. Anthony’s Catholic Search</span>' + nav + '</nav><main>' + body + '</main></div></body></html>';
}
const write = (rel, html) => { const f = path.join(outRoot, rel, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const urls = []; const idx = [];
for (const [id, name, slug] of BOOKS) {
  const f = path.join(dataDir, 'catechism', id + '.txt'); if (!fs.existsSync(f)) { console.log('catechism pages: missing', f); continue; }
  const items = parse(fs.readFileSync(f, 'utf8')); if (items.length < 20) { console.log('catechism pages: too few questions in', id, items.length); continue; }
  const groups = []; const byKey = new Map();
  items.forEach((it, i) => { const key = it.lesson || ('Questions ' + (Math.floor(i / 25) * 25 + 1) + ' to ' + Math.min(items.length, Math.floor(i / 25) * 25 + 25)); if (!byKey.has(key)) { const g = { key, title: it.lesson ? nice(it.lesson) : key, items: [] }; byKey.set(key, g); groups.push(g); } byKey.get(key).items.push(it); });
  fs.rmSync(path.join(outRoot, DIR, slug), { recursive: true, force: true });
  groups.forEach((g, gi) => {
    const rel = DIR + '/' + slug + '/lesson-' + (gi + 1) + '/', first = g.items[0], title = name + ', ' + g.title + ': questions and answers';
    const desc = ('Q. ' + first.q + ' A. ' + first.a).slice(0, 155).replace(/\s+\S*$/, '') + '…';
    const pn = '<div class="pn"><span>' + (gi > 0 ? '<a href="../lesson-' + gi + '/">← ' + esc(groups[gi - 1].title) + '</a>' : '') + '</span><span>' + (gi < groups.length - 1 ? '<a href="../lesson-' + (gi + 2) + '/">' + esc(groups[gi + 1].title) + ' →</a>' : '') + '</span></div>';
    const body = '<p><a href="../../">Catechism questions</a> / <a href="../">' + esc(name) + '</a></p><h1>' + esc(name) + ': ' + esc(g.title) + '</h1><div class="qa">' + g.items.map((it) => '<h2 id="q' + esc(it.n) + '">' + esc(it.n) + '. ' + esc(it.q) + '</h2><p>' + esc(it.a) + '</p>').join('') + '</div>' + pn + '<p><a class="btn" href="../../../#catechism">Open in the app</a></p>';
    write(rel, page(rel, title, desc, body, [['St. Anthony’s Catholic Search', SITE + '/'], ['Catechism questions', SITE + '/' + DIR + '/'], [name, SITE + '/' + DIR + '/' + slug + '/'], [g.title, SITE + '/' + rel]]));
    urls.push(SITE + '/' + rel);
  });
  const brel = DIR + '/' + slug + '/';
  write(brel, page(brel, name + ': all lessons', 'Every lesson of the ' + name + ', with each question and its answer.', '<p><a href="../">Catechism questions</a></p><h1>' + esc(name) + '</h1><p>' + items.length + ' questions in ' + groups.length + ' lessons. The Baltimore Catechism is in the public domain.</p><ul class="ls">' + groups.map((g, gi) => '<li><a href="lesson-' + (gi + 1) + '/">' + esc(g.title) + '</a> (' + g.items.length + ' questions)</li>').join('') + '</ul>', [['St. Anthony’s Catholic Search', SITE + '/'], ['Catechism questions', SITE + '/' + DIR + '/'], [name, SITE + '/' + brel]]));
  urls.push(SITE + '/' + brel); idx.push([name, slug, items.length, groups.length]);
}
if (idx.length) {
  const irel = DIR + '/';
  write(irel, page(irel, 'Baltimore Catechism Questions and Answers', 'Read the questions and answers of the Baltimore Catechism No. 1, No. 2 and No. 3, lesson by lesson.', '<h1>Baltimore Catechism questions and answers</h1><p>The classic American question-and-answer catechism, in the public domain. Pick a book, then a lesson.</p><ul class="ls">' + idx.map((x) => '<li><a href="' + x[1] + '/">' + esc(x[0]) + '</a> (' + x[2] + ' questions, ' + x[3] + ' lessons)</li>').join('') + '</ul><p><a class="btn" href="../#catechism">Open the catechism in the app</a></p>', [['St. Anthony’s Catholic Search', SITE + '/'], ['Catechism questions', SITE + '/' + irel]]));
  urls.push(SITE + '/' + irel);
  // keep sitemap.xml in step: drop old catechism-questions lines, add the new ones
  const sm = path.join(outRoot, 'sitemap.xml');
  if (fs.existsSync(sm)) {
    const today = new Date().toISOString().slice(0, 10);
    let x = fs.readFileSync(sm, 'utf8').split('\n').filter((l) => l.indexOf('/' + DIR + '/') < 0).join('\n');
    x = x.replace('</urlset>', urls.map((u) => '  <url><loc>' + u + '</loc><lastmod>' + today + '</lastmod><changefreq>yearly</changefreq><priority>0.6</priority></url>').join('\n') + '\n</urlset>');
    fs.writeFileSync(sm, x);
  }
}
console.log('catechism pages:', urls.length);
