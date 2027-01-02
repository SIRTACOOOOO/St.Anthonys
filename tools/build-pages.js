// Writes plain, crawlable pages (/prayers/, /prayers/<id>/) from the prayer text in src/data.js, plus sitemap.xml.
// Run by build.js. The app itself still lives at /#prayers; these pages end with an "Open in the app" button.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), src = path.join(__dirname, 'src');
const SITE = 'https://sancti-antonii.com';
const ctx = { window: {}, document: {}, localStorage: { getItem() { return null; } }, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(src, 'data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(src, 'prayers-extra.js'), 'utf8') + '\n;this.__P=PRAYERS;', ctx);
const P = ctx.__P;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const crumbs = (items) => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: x[1] })) }) + '<\/script>';
const paras = (s) => String(s).split(/\n{1,}/).map((x) => '<p>' + esc(x) + '</p>').join('\n');
const CSS = 'body{margin:0;background:#faf6ea;color:#2b2118;font:18px/1.6 Georgia,"Times New Roman",serif}main{max-width:720px;margin:0 auto;padding:28px 20px 60px}h1{font-size:2rem;line-height:1.2;margin:.2em 0 .3em}h2{font-size:1.3rem;margin:1.6em 0 .3em}a{color:#8a6a1f}.top{font-size:.95rem;border-bottom:1px solid #c9a24a;padding-bottom:10px;margin-bottom:18px}.btn{display:inline-block;background:#8a6a1f;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;margin:12px 0}.la{font-style:italic;color:#5b4a2a}details{margin:.8em 0}summary{cursor:pointer;color:#8a6a1f}ul.toc{columns:2;padding-left:1.2em}@media(max-width:560px){ul.toc{columns:1}}@media(prefers-color-scheme:dark){body{background:#1b1712;color:#eadfc8}a,summary{color:#d9b25c}.btn{background:#c9a24a;color:#1b1712}.la{color:#cdbb92}}';
const page = (rel, title, desc, body) => {
  const url = SITE + '/' + rel;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '"><link rel="canonical" href="' + url + '">' + crumbs([['St. Anthony’s Catholic Search', SITE + '/'], ['Prayers', SITE + '/prayers/'], [title.split(' · ')[0], url]]) + '<link rel="icon" href="' + '../'.repeat(rel.split('/').filter(Boolean).length) + 'favicon-48.png"><style>' + CSS + '</style></head><body><main><div class="top"><a href="' + '../'.repeat(rel.split('/').filter(Boolean).length) + '">St. Anthony’s Catholic Search</a> · <a href="' + '../'.repeat(rel.split('/').filter(Boolean).length - 1 || 0) + (rel.split('/').filter(Boolean).length > 1 ? '' : '') + '">' + '</a></div>' + body + '</main></body></html>';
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
out('prayers', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Catholic Prayers in English and Latin · St. Anthony’s Catholic Search</title><meta name="description" content="Traditional Catholic prayers in English and Latin: the Our Father, Hail Mary, Glory Be, Act of Contrition, litanies and more."><link rel="canonical" href="' + SITE + '/prayers/">' + crumbs([['St. Anthony’s Catholic Search', SITE + '/'], ['Prayers', SITE + '/prayers/']]) + '<link rel="icon" href="../favicon-48.png"><style>' + CSS + '</style></head><body><main><div class="top"><a href="../">St. Anthony’s Catholic Search</a></div><h1>Catholic Prayers</h1><p>Traditional Catholic prayers in English, with the Latin where there is one. Pick a prayer, or open them all in the app with your own list and settings.</p><p><a class="btn" href="../#prayers">Open in the app</a></p><ul class="toc">' + list + '</ul></main></body></html>');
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
  h = h.replace(/<script type="application\/ld\+json" id="ld-site">[\s\S]*?<\/script>/, '');
  fs.mkdirSync(path.join(root, dir), { recursive: true }); fs.writeFileSync(path.join(root, dir, 'index.html'), h);
  urls.push({ loc: SITE + '/' + dir + '/', pr: '0.8', cf: 'daily' });
}


// ---- Pages that answer a common question in plain text, inside the normal app layout (sidebar and all).
const todayScript = (kind) => '<script>(function(){function go(){try{var L=window.Liturgy,d=new Date(),u=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));var out=[];[["of","Ordinary Form (New Order)"],["ef","Traditional Latin Mass (1962)"]].forEach(function(f){var r=L.compute(u,f[0]);var o=window.obligations?window.obligations(u,f[0]):{};var t="<b>"+f[1]+":</b> "+r.name+(r.label?" ("+r.label+")":"")+", "+r.color+".";' + (kind === 'fast' ? 'var a=[];if(o.fast)a.push("fast");if(o.abst&&String(o.abst).trim())a.push(o.part?"partial abstinence from meat":"abstinence from meat");t+=" "+(a.length?"Today: "+a.join(" and ")+".":(o.dispensed?"":"No fast or abstinence is required today."))+(o.dispensed?" "+o.dispensed:"");' : '') + 'out.push("<p>"+t+"</p>");});var el=document.getElementById("seoToday");if(el)el.innerHTML="<h3>Today, "+d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"})+"</h3>"+out.join("");}catch(e){}}if(document.readyState==="complete")setTimeout(go,300);else addEventListener("load",function(){setTimeout(go,300);});})();<\/script>';
const ART = {
  fasting: '<section class="card seo-article" id="seoArticle"><h2>Fasting and abstinence in the Catholic Church</h2><div id="seoToday"></div>' +
    '<h3>Is there abstinence today?</h3><p>The box above is worked out for today from the rules below, for both the New Order (Ordinary Form) and the Traditional Latin Mass (1962). It updates every day. Your own bishop may set different rules, so check with your diocese for anything important.</p>' +
    '<h3>New Order (Ordinary Form)</h3><p>Canon 1251 of the Code of Canon Law: abstinence from meat, or from some other food as determined by the Episcopal Conference, is to be observed on all Fridays, unless a solemnity falls on a Friday. Abstinence and fasting are to be observed on Ash Wednesday and Good Friday. So, for example, on a Friday that is a solemnity (such as January 1, Mary, the Holy Mother of God) there is no abstinence. Abstinence binds those who have completed their fourteenth year (canon 1252); fasting binds adults from eighteen until the beginning of their sixtieth year. In the United States the bishops allow another act of penance on Fridays outside Lent, but Fridays in Lent stay days of abstinence from meat.</p>' +
    '<h3>Traditional (1962 calendar)</h3><p>Under the Code of 1917 as it stood in 1962, days of complete abstinence include all Fridays, Ash Wednesday, Good Friday, the Ember Fridays, and the vigils of the Assumption and of Christmas. Days of fast with partial abstinence include the weekdays of Lent, Holy Saturday, the Ember Wednesdays and Saturdays, and the vigil of Pentecost. Abstinence begins at age seven and fasting runs from age twenty-one to the beginning of the sixtieth year. This site also lifts fasting and abstinence on first-class feasts outside Lent. A first-class feast that falls during Lent, including on a Friday of Lent, does not dispense from the fast or the abstinence, and neither do Ash Wednesday, Holy Week and vigils. (In the New Order a solemnity on a Friday does lift abstinence, even in Lent.)</p>' +
    '<h3>Where these rules come from</h3><p>Canons 1244 to 1253 of the Code of Canon Law (1983) cover feast days and days of penance. The day-by-day calendar on this site applies them automatically. The full year is in the calendar section above.</p></section>' + todayScript('fast'),
  feast: '<section class="card seo-article" id="seoArticle"><h2>What is today\'s feast in the Catholic calendar?</h2><div id="seoToday"></div>' +
    '<h3>How the day is named</h3><p>In the New Order (General Roman Calendar) each day is a Solemnity, a Feast, a Memorial, an optional Memorial or an ordinary weekday, and Sundays and the seasons of Advent, Christmas, Lent, Easter and Ordinary Time come first. In the Traditional calendar of 1962 each day has a class, from First Class (the highest) to Fourth Class, and feasts are ranked as doubles and semidoubles. The boxes above give today\'s celebration and its liturgical color for both forms.</p>' +
    '<h3>Liturgical colors</h3><p>White or gold is used for the seasons of Christmas and Easter and for feasts of the Lord, Our Lady and the saints who were not martyrs. Red is used for Pentecost, the Passion and the martyrs. Green is used in Ordinary Time (after Epiphany and Pentecost in the Traditional calendar). Violet is used in Advent and Lent, and rose on Gaudete and Laetare Sundays. Black may be used in the Traditional calendar on Good Friday and at Masses for the dead. Blue is used on this site for Marian feasts.</p></section>' + todayScript('feast'),
  saint: '<section class="card seo-article" id="seoArticle"><h2>Saint of the day</h2><div id="seoToday"></div>' +
    '<h3>How the saint of the day is chosen</h3><p>Each day of the Church year commemorates a saint, a feast of the Lord or Our Lady, or the season itself. The saint named above comes from the General Roman Calendar (New Order) and the 1962 calendar. Many more saints are remembered in the Roman Martyrology and in local calendars, and you can search the lives of the saints in the section above.</p></section>' + todayScript('feast')
};
const NEWPAGES = [
  ['fasting-and-abstinence', 'calendar', 'Is There Abstinence Today? Catholic Fasting and Abstinence Rules', 'Is today a day of fasting or abstinence? Catholic rules for the New Order and the Traditional Latin Mass, with Ash Wednesday, Fridays, Lent, Ember days and solemnities.', ART.fasting, 'Fasting and abstinence'],
  ['feast-of-the-day', 'calendar', 'Today\'s Feast and Liturgical Color: Catholic Calendar', 'Today\'s feast, its rank and liturgical color in the New Order and the Traditional Latin Mass calendar.', ART.feast, 'Feast of the day'],
  ['saint-of-the-day', 'saints', 'Saint of the Day and Lives of the Saints', 'Who is the saint of the day? Today\'s saint in the Catholic calendar, and a search of the lives of the saints.', ART.saint, 'Saint of the day']
];
for (const [dir, id, title, desc, article, crumb] of NEWPAGES) {
  let h = APP;
  h = h.replace('<head>', '<head><base href="../">' + guard(id));
  h = h.replace(/<title>[^<]*<\/title>/, '<title>' + esc(title) + ' · St. Anthony’s Catholic Search</title>');
  h = h.replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(desc) + '">');
  h = h.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + SITE + '/' + dir + '/">' + crumbs([['St. Anthony’s Catholic Search', SITE + '/'], [crumb, SITE + '/' + dir + '/']]));
  h = h.replace(/<script type="application\/ld\+json" id="ld-site">[\s\S]*?<\/script>/, '');
  h = h.replace('<footer class="foot">', article + '<footer class="foot">');
  fs.mkdirSync(path.join(root, dir), { recursive: true }); fs.writeFileSync(path.join(root, dir, 'index.html'), h);
  urls.push({ loc: SITE + '/' + dir + '/', pr: '0.9', cf: 'daily' });
}

const today = new Date().toISOString().slice(0, 10);
const oldSm = fs.existsSync(path.join(root, 'sitemap.xml')) ? fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').split('\n').filter((l) => l.indexOf('/catechism-questions/') >= 0) : []; // written by build-catechism.js
fs.writeFileSync(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => '  <url><loc>' + u.loc + '</loc><lastmod>' + today + '</lastmod><changefreq>' + u.cf + '</changefreq><priority>' + u.pr + '</priority></url>').join('\n') + (oldSm.length ? '\n' + oldSm.join('\n') : '') + '\n</urlset>\n');
console.log('pages: prayers +', P.length, '; sitemap urls', urls.length);
