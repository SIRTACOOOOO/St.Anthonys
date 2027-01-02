/* ===================== Home, Calendar, Readings ===================== */
const dayOfYear = (d) => Math.floor((d - Liturgy.U(d.getUTCFullYear(), 1, 1)) / 864e5);
const quoteOfDay = (d) => QUOTES[(dayOfYear(d) + d.getUTCFullYear() * 7) % QUOTES.length];
const longDate = (d) => Liturgy.DOWN[d.getUTCDay()] + ", " + Liturgy.MON[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear();

/* the "saint of the day": first saint-type entry for that date in the chosen form */
function saintOfDay(d, f){
  const r = dayInfo(d, f); const md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  const list = Liturgy.DATA[f].map[md] || [];
  const saints = list.filter((e) => /^(St|Ss|Bl)\./.test(e.name) && (f === "ef" ? e.cls > 0 : true));
  const e = saints[0] || list.filter((e) => /^(St|Ss|Bl)\./.test(e.name))[0];
  return { r, e, name: e ? e.name : (/^(St|Ss|Bl)\./.test(r.name) ? r.name : "") };
}

/* ---------- Home ---------- */
function formToggleChips(fn){
  const l = KINDS_ON(); if(l.length < 2) return "";
  const LB = { of:"Ordinary Form", ef:"Traditional 1962", ec:"Byzantine Catholic" };
  return '<div class="chips" role="group" aria-label="Form">' + l.map((k) => '<button class="chip" data-f="' + k + '" aria-pressed="' + (kind() === k) + '">' + LB[k] + "</button>").join("") + "</div>" ;
}
function bindFormChips(root){ root.querySelectorAll("[data-f]").forEach((b) => b.onclick = () => setForm(b.dataset.f)); }

async function homeInit(){
  const root = $("p-home"); const d = todayUTC(); const f = form(); const r = dayInfo(d, f); const q = quoteOfDay(d); const sd = saintOfDay(d, f);
  root.innerHTML =
    '<section class="hero"><h1 class="heroTitle"><img class="heroIcon" alt="" width="56" height="56" src="icons/anthony-green.svg"><span>St. Anthony’s Catholic Search</span></h1><p>Search the web, or search everything on this site — Scripture, catechisms, prayers, saints, articles and shops.</p>' +
    '<form class="sbox" id="homeForm" role="search"><span class="badge">' + ic("search") + '<span id="engBadge">' + esc(engine().name) + '</span></span><input id="homeQ" type="search" autocomplete="off" placeholder="Search…" aria-label="Search">' +
    '<button class="primary" type="submit" id="goWeb">' + ic("external") + '<span>Search ' + esc(engine().name) + '</span></button><button class="primary" type="button" id="goSite" style="background:var(--brand2);color:var(--onbrand)">' + ic("church") + '<span>Search this site</span></button></form>' +
    '<div class="row tryrow" style="margin-top:10px;font-size:13px;opacity:.85"><span>Try:</span> <button class="ghost" data-try="John 3:16">John 3:16</button><button class="ghost" data-try="CCC 1324">CCC 1324</button><button class="ghost" data-try="Memorare">Memorare</button><button class="ghost" data-try="Aquinas">Aquinas</button></div></section>' +
    '<div id="siteRes"></div>' +
    '<div id="hBlocks"><div id="hDaily"><h2 id="hTodayH">Today</h2><div class="grid g2" id="dash">' +
      '<div class="card" id="cToday"></div><div class="card" id="cRead"></div><div class="card" id="cSaint"></div>' +
      '<div class="card" id="cQuote"><div class="kicker">' + ic("quote") + 'Quote of the day</div><p class="quote">“' + esc(q[0]) + '”</p><div class="meta">— ' + esc(q[1]) + ' · ' + esc(q[2]) + '</div><div class="row" style="margin-top:10px"><button class="ghost" id="shQ">' + ic("share") + ' Share</button><button class="ghost" id="nxQ">' + ic("refresh") + ' Another</button></div></div>' +
    '</div></div><div id="hEd"></div>' +
    '<div id="hArtsWrap"><h2 style="margin-top:26px">Latest articles</h2><div id="homeArts"><div class="empty">Loading articles…</div></div><p><button class="ghost" data-go="articles">All articles ' + ic("next") + '</button></p></div>' +
    '<div id="hLib"><h2 style="margin-top:26px">Explore the library</h2><div class="grid g3">' +
    [["book","Daily Readings","Mass readings, new and traditional","readings"],["heart","Prayers","Classic prayers, FishEaters and more","prayers"],["book","The Bible","Douay-Rheims and other translations","bible"],["docs","Catechisms","CCC, Baltimore and more","catechism"],["star","Saints","Search saints with feast days","saints"],["box","Shopping","Catholic shops in one place","shopping"],["church","Find Mass","Parish and Latin Mass near you","mass"],["network","Catholic Hub","Every Catholic site, searchable","hub"],["calendar","Calendar","Feasts and colors — subscribable","calendar"],["headphones","Podcasts","Catholic shows you can play here","podcasts"],["docs","Books","Free Catholic library and reader","books"],["star","Eucharistic Miracles","Miracles of the world","miracles"]]
      .map((t) => '<button class="tile" data-go="' + t[3] + '">' + ic(t[0]) + "<b>" + t[1] + "</b><span>" + t[2] + "</span></button>").join("") + "</div></div></div>";
  homeApply(root); edRender("home");
  $("homeForm").onsubmit = (e) => { e.preventDefault(); const v = $("homeQ").value.trim(); if(v) webSearch(v); };
  $("goSite").onclick = () => runSiteSearch($("homeQ").value.trim());
  root.querySelectorAll("[data-try]").forEach((b) => b.onclick = () => { $("homeQ").value = b.dataset.try; runSiteSearch(b.dataset.try); });
  root.querySelectorAll("[data-go]").forEach((b) => b.onclick = () => go(b.dataset.go));
  $("shQ").onclick = () => share("Quote of the day", "“" + q[0] + "” — " + q[1] + " (" + q[2] + ")");
  let qi = 0; $("nxQ").onclick = () => { qi++; const x = QUOTES[(dayOfYear(d) + qi * 5) % QUOTES.length]; root.querySelector(".quote").textContent = "“" + x[0] + "”"; root.querySelector(".quote + .meta").textContent = "— " + x[1] + " · " + x[2]; };
  // Today card
  $("cToday").innerHTML = '<div class="kicker">' + ic("calendar") + longDate(d) + '</div><h3>' + dotc(r.color) + " " + esc(r.name) + '</h3><div class="meta">' + esc(cap(r.color)) + " · <b>" + esc(rankText(r, f)) + "</b>" + " · " + esc(r.season) + " · " + formName(f) + "</div>" +
    (r.also.length ? '<p class="meta">Also: ' + esc(r.also.slice(0, 3).join("; ")) + "</p>" : "") + (r.optional.length ? '<p class="meta">Optional: ' + esc(r.optional.slice(0, 3).join("; ")) + "</p>" : "") + obLine(d, f) + formToggleChips() +
    '<button class="ghost" data-go="calendar">' + ic("calendar") + " Open calendar</button>";
  bindFormChips($("cToday")); $("cToday").querySelector("[data-go]").onclick = () => go("calendar");
  // Saint card
  $("cSaint").innerHTML = '<div class="kicker">' + ic("star") + "Saint of the day</div>" + (sd.name ? "<h3>" + esc(sd.name) + '</h3><div class="row"><button class="ghost" id="rdSaint">' + ic("docs") + ' Read here</button><button class="ghost" data-go="saints">' + ic("star") + " Saints</button></div>" : '<p class="meta">No saint is assigned to today in this calendar — see the Saints page.</p><button class="ghost" data-go="saints">Browse saints</button>');
  $("cSaint").querySelectorAll("[data-go]").forEach((b) => b.onclick = () => go("saints"));
  if($("rdSaint")) $("rdSaint").onclick = () => go("saint", sd.name.replace(/\s*\(.*$/, ""));
  // Readings card
  if(kind() === "ec" && window.byzTitle) homeEc(d); else { $("cSaint").style.display = ""; homeReadings(d, f, r); }
  // Articles
  if(homeOn("articles")) loadAllArticles().then((items) => { $("homeArts").innerHTML = items.length ? '<div class="list">' + items.slice(0, 5).map(articleRow).join("") + "</div>" : '<div class="empty">No articles could be loaded right now. Open the Articles page to retry.</div>'; bindArticleRows($("homeArts"), items.slice(0, 5)); });
}
function obCell(d){ if(kind() === "ec" || !window.obligations) return ""; const b = obligBadge(window.obligations(d, form()), 11); return b ? '<span class="ob">' + b + "</span>" : ""; }
function obLine(d, f){ if(kind() === "ec" || !window.obligations) return ""; const o = window.obligations(d, f); const b = obligBadge(o, 18); if(!b){ return o.dispensed ? '<div class="note" style="margin:8px 0"><i>' + esc(o.dispensed) + "</i></div>" : ""; } const tx = [o.fast, o.abst && o.abst.trim()].filter(Boolean).join(" · "); return '<div class="note" style="margin:8px 0">' + b + " " + esc(tx) + "</div>"; }
/* Front page in the Byzantine Catholic view: the day, readings and fasting come from the Byzantine feed */
async function homeEc(d){
  const ct = $("cToday"), cs = $("cSaint"), cr = $("cRead"); cs.style.display = "none";
  ct.querySelector("h3").textContent = "Byzantine Catholic day"; const mt = ct.querySelector(".meta"); mt.textContent = "Loading…"; ct.querySelectorAll("p.meta").forEach((x) => x.remove());
  cr.innerHTML = '<div class="kicker">' + ic("book") + 'Today’s readings (Byzantine)</div><div id="hByz"></div><div class="row" style="margin-top:10px"><button class="primary" id="rdAllEc">' + ic("book") + " All readings</button></div>"; $("rdAllEc").onclick = () => go("readings");
  const L = await window.byzTitle(d);
  if(L){ ct.querySelector("h3").textContent = L[0].t; mt.textContent = L.slice(1).map((x) => x.t).join(" · ") || window.byzLabel(); }
  else { const m = window.melDay ? window.melDay(d, window.melHow()).filter((x) => !x.fast) : []; ct.querySelector("h3").textContent = m.length ? m[0].name : "Byzantine Catholic"; mt.textContent = window.byzChurch && window.byzChurch() === "mel" ? "No major feast or fast listed in the Melkite calendar for today" : "Computed in this app; the day-by-day calendar couldn’t be loaded"; }
  window.byzDayCard(d, $("hByz"), "short");
}
async function homeReadings(d, f, r){
  const c = $("cRead"); c.innerHTML = '<div class="kicker">' + ic("book") + "Today’s Mass readings</div>";
  if(f === "ef"){
    c.innerHTML += "<h3>" + esc(r.name) + '</h3><div id="rdBody" class="meta">Loading the Epistle and Gospel…</div><div class="row" style="margin-top:10px"><button class="primary" id="rdTlm">' + ic("book") + ' Full propers</button><a class="ghost" target="_blank" rel="noopener" href="' + doUrl(d) + '">' + ic("external") + " Divinum Officium</a></div>";
    $("rdTlm").onclick = () => go("readings");
    const t = await loadTlm(d); const box = $("rdBody"); if(!box) return;
    if(!t){ box.innerHTML = '<span class="meta">Today’s Epistle and Gospel couldn’t be loaded right now. Use “Full propers” or Divinum Officium.</span>'; return; }
    const pr = t.mm[0]; const ep = tlmSec(pr, /epist|lectio|lesson/i, /gospel|evang/i), go_ = tlmSec(pr, /gospel|evang/i, /last|initium|ultim|communion|offertory/i);
    const REF = /\b((?:[1-3]|I{1,3})?\s?[A-Z][A-Za-z]{1,14}\.?(?:\s+of\s+[A-Z][a-z]+)?)\s+(\d{1,3}\s*[:,.]\s*\d{1,3}(?:\s*[-–,]\s*\d{1,3}[a-z]?)*)/;
    const refOf = (sec) => {
      const rows = (sec.body || []).slice(0, 4);
      for(const row of rows) for(const cell of (Array.isArray(row) ? row : [row])){
        for(const ln of tlmStrip(cell).split("\n")){ const t = ln.replace(/^[!+\s]+/, "").trim(); if(t.length <= 60){ const m = t.match(REF); if(m) return (m[1] + " " + m[2]).replace(/\s+/g, " ").replace(/\s*:\s*/, ":"); } }
      }
      const txt = rows.map((row) => tlmStrip(Array.isArray(row) ? row.join(" ") : row)).join(" ");
      const m = txt.match(/(?:according to|secundum)\s+(?:St\.?\s+|S\.\s+)?(Matthew|Mark|Luke|John|Matth[aä]e?um|Marcum|Luc[aä]m|Ioannem|Joannem)/i);
      if(m){ const k = m[1].toLowerCase(); return k.startsWith("matt") ? "Matthew" : k.startsWith("mar") ? "Mark" : k.startsWith("luc") ? "Luke" : "John"; }
      return "";
    };
    const line = (lab, secs) => { const refs = secs.map(refOf).filter(Boolean); return refs.length ? "<div><b>" + lab + ":</b> " + refs.map((r) => '<button class="ghost" data-ref="' + esc(r) + '">' + esc(r) + "</button>").join(" ") + "</div>" : "<div><b>" + lab + ':</b> <span class="meta">see Full propers</span></div>'; };
    box.innerHTML = (line("Epistle", ep) + line("Gospel", go_)) || '<span class="meta">Open “Full propers” to read today’s Mass.</span>';
    box.querySelectorAll("[data-ref]").forEach((b) => b.onclick = () => go("readings"));
    box.classList.remove("meta");
  } else {
    c.innerHTML += '<div id="rdBody" class="meta">Loading…</div><div class="row" style="margin-top:10px"><button class="primary" id="rdAll">' + ic("book") + " All readings</button></div>";
    $("rdAll").onclick = () => go("readings");
    const res = await loadDayOF(d);
    $("rdBody").innerHTML = res ? readingRefs(res).map((x) => '<div><b>' + esc(x[0]) + ':</b> <button class="ghost" data-ref="' + esc(x[1]) + '">' + esc(x[1]) + "</button></div>").join("") || '<span class="meta">Open “All readings” to see today’s readings.</span>' : '<span class="meta">Today’s readings could not be loaded. <a href="https://bible.usccb.org/daily-bible-reading" target="_blank" rel="noopener">Read them on USCCB ↗</a></span>';
    $("rdBody").querySelectorAll("[data-ref]").forEach((b) => b.onclick = () => go("bible", b.dataset.ref));
  }
}

/* ---------- Site search (everything on this site) ---------- */
async function runSiteSearch(q){
  const out = $("siteRes"); if(!q){ out.innerHTML = '<div class="empty">Type something to search this site.</div>'; return; }
  const res = []; const add = (kind, ic_, title, sub, fn, img) => res.push({ kind, ic_, title, sub, fn, img });
  const ref = parseRef(q); const cc = q.match(/^(?:ccc|catechism|cat\.?)\s*#?\s*(\d{1,4})$/i) || (/^\d{1,4}$/.test(q) ? [0, q] : null);
  if(ref && !cc) add("Scripture", "book", q, "Open in the Bible", () => go("bible", q));
  if(cc && +cc[1] >= 1 && +cc[1] <= 2865) add("Catechism", "docs", "Catechism of the Catholic Church §" + cc[1], "Open paragraph", () => go("ccc", cc[1]));
  add("Scripture", "book", "Search the Bible for “" + q + "”", "Douay-Rheims keyword search", () => { BIBLE_Q = q; go("bible"); });
  add("Catechism", "docs", "Search the Baltimore Catechisms for “" + q + "”", "Question-and-answer search", () => { CAT_Q = q; go("catechism"); });
  if(typeof tocSearch === "function") tocSearch(q).slice(0, 6).forEach((t) => add("Catechism", "docs", t.title, t.sub, () => go("catechism", "toc:" + t.id)));
  const top = (arr, f, n) => arr.map((x) => ({ x, s:fzScore(q, f(x)) })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map((o) => o.x);
  top(PRAYERS, (p) => p.t + " " + p.en + " " + (p.tags || ""), 5).forEach((p) => add("Prayer", "heart", p.t, p.en.slice(0, 90) + "…", () => go("prayer", p.id)));
  const seen = new Set();
  top(SAINTS, (s) => s[0] + " " + s[1], 6).forEach((s) => { seen.add(s[0]); add("Saint", "star", "St. " + s[0], s[1] + feastLine(s[0]), () => go("saint", s[0])); });
  Liturgy.feastsFor(q, 6).filter((x) => x.form === form()).forEach((x) => { if(!seen.has(x.name)) { seen.add(x.name); add("Feast", "calendar", x.name, x.date + " · " + formName(x.form), () => { calSel = Liturgy.U(todayUTC().getUTCFullYear(), x.m, x.d); go("calendar"); }); } });
  top(hubItems(), (h) => h.n + " " + h.d + " " + h.c, 6).forEach((h) => add("Site", "network", h.n, h.d, () => h.u ? window.open(h.u, "_blank", "noopener") : webSearch(h.find)));
  top(QUOTES, (x) => x[0] + " " + x[1], 3).forEach((x) => add("Quote", "quote", "“" + x[0].slice(0, 110) + (x[0].length > 110 ? "…" : "") + "”", x[1] + " · " + x[2], () => share("Quote", "“" + x[0] + "” — " + x[1])));
  top(PODCASTS, (p) => p[0] + " " + p[1] + " " + p[2], 4).forEach((p) => add("Podcast", "headphones", p[0], p[1], () => go("podcasts", podSlug(p))));
  top(STORES, (s) => s.name + " " + s.blurb + " " + s.cat, 4).forEach((s) => add("Shop", "box", s.name, s.blurb, () => { SHOP.q = q; go("shopping"); }));
  top(ART.items || [], (a) => a.title + " " + a.excerpt, 6).forEach((a) => add("Article", "article", a.title, a.source, () => openArticle(a)));
  if(typeof BK !== "undefined" && BK.items) top(BK.items, (b) => b.t + " " + b.s, 5).forEach((b) => add("Book", "docs", b.t, b.s, () => go("books")));
  const render = () => {
    const prods = (SHOP.items || []).map((p) => ({ p, s:fzScore(q, p.title + " " + (p.type || "") + " " + (((STORES.find((s) => s.id === p.store) || {}).name) || "")) })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s).slice(0, 12).map((o) => o.p);
    const all = res.filter((r) => r.kind !== "Product").concat(prods.map((p) => ({ kind:"Product", ic_:"box", title:p.title, sub:[money(p.price), (STORES.find((s) => s.id === p.store) || {}).name].filter(Boolean).join(" · "), img:p.img, fn:() => { window.open(p.url, "_blank", "noopener"); } })));
    const groups = new Map(); all.forEach((r) => { if(!groups.has(r.kind)) groups.set(r.kind, []); groups.get(r.kind).push(r); });
    const flat = []; const html = [...groups].map(([k, arr]) => { const rows = arr.map((x) => { flat.push(x); return '<button class="item" data-i="' + (flat.length - 1) + '">' + (x.img ? '<img class="resimg" src="' + esc(x.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : ic(x.ic_)) + "<span><b>" + esc(x.title) + "</b><small>" + esc(x.sub) + '</small></span><span class="go">' + (k === "Product" ? "Shop " + ic("external") : "Open " + ic("next")) + "</span></button>"; }).join("");
      return arr.length > 1 ? '<details class="resgrp" open><summary><b>' + esc(k) + '</b> <span class="meta">(' + arr.length + ')</span></summary><div class="list">' + rows + "</div></details>" : '<div class="resgrp one"><div class="list">' + rows + "</div></div>"; }).join("");
    out.innerHTML = '<div class="card" style="margin-bottom:22px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Results on this site for “' + esc(q) + '”</h2><button class="ghost" id="clrRes">' + ic("close") + ' Clear</button></div><div style="margin-top:12px">' + html + "</div>" +
      (ART.loaded && !SHOP.pending ? "" : '<p class="meta">Some articles and shop items are still loading, so they may not be included yet.</p>') + "</div>";
    out.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => flat[+b.dataset.i].fn());
    $("clrRes").onclick = () => { out.innerHTML = ""; };
  };
  render(); out.scrollIntoView({ block:"nearest" });
  if(!SHOP.loaded && typeof loadShop === "function") loadShop().then(() => { if($("siteRes") === out && out.innerHTML) render(); }).catch(() => {});
  else if(SHOP.pending > 0) setTimeout(() => { if(out.innerHTML) render(); }, 4000);
}
function feastLine(name){ const f = Liturgy.feastsFor(name, 4); if(!f.length) return ""; const of = f.find((x) => x.form === "of"), ef = f.find((x) => x.form === "ef"); return " · " + (of ? "New: " + of.date : "") + (of && ef ? " · " : "") + (ef ? "TLM: " + ef.date : ""); }
let BIBLE_Q = "", CAT_Q = "";

/* ---------- Calendar ---------- */
let calSel = null, calMon = null;
const COLORS = ["white","red","green","violet","rose","black"];
inits.calendar = (force) => {
  const root = $("p-calendar"); if(!calSel) calSel = todayUTC(); if(!calMon) calMon = Liturgy.U(calSel.getUTCFullYear(), calSel.getUTCMonth() + 1, 1);
  drawCal(root);
};
function drawCal(root){
  const f = form(); const y = calMon.getUTCFullYear(), m = calMon.getUTCMonth(); const first = Liturgy.U(y, m + 1, 1); const start = Liturgy.add(first, -first.getUTCDay());
  let cells = "";
  for(let i = 0; i < 42; i++){ const d = Liturgy.add(start, i); const r = dayInfo(d, f); const isT = +d === +todayUTC();
    cells += '<button data-d="' + Liturgy.ymd(d) + '" class="' + (d.getUTCMonth() !== m ? "o " : "") + (+d === +calSel ? "sel" : "") + '"' + (isT ? ' aria-current="date"' : "") + '><b>' + d.getUTCDate() + dotc(r.color) + '</b><span class="n">' + esc(r.name.replace(/^The /, "")) + "</span>" + (r.label && !/^Sunday$/.test(r.label) ? '<small class="cls">' + esc(r.label) + "</small>" : "") + obCell(d) + "</button>"; }
  const sel = dayInfo(calSel, f);
  root.innerHTML = '<h1>Calendar</h1><p class="lead">The feast of the day and its liturgical color, for the Ordinary Form (US) and the Traditional 1962 calendar.</p>' + formToggleChips() +
    '<div class="row" style="justify-content:space-between;margin:10px 0"><div class="row"><button class="ghost" id="cPrev" aria-label="Previous month">' + ic("prev") + '</button><h2 style="margin:0;min-width:11ch;text-align:center">' + Liturgy.MON[m] + " " + y + '</h2><button class="ghost" id="cNext" aria-label="Next month">' + ic("next") + '</button></div><button class="ghost" id="cToday">Today</button></div>' +
    '<div class="cal">' + Liturgy.DOWN.map((x) => '<div class="h">' + x.slice(0, 3) + "</div>").join("") + cells + "</div>" +
    '<div class="card" style="margin-top:16px"><div class="kicker">' + longDate(calSel) + " · " + formName(f) + "</div><h2>" + dotc(sel.color) + " " + esc(sel.name) + '</h2><div class="meta">' + esc(cap(sel.color)) + " · <b>" + esc(rankText(sel, f)) + "</b>" + " · " + esc(sel.season) + "</div>" +
    (sel.also.length ? "<p>" + sel.also.map(esc).join("<br>") + "</p>" : "") + (sel.optional.length ? '<p class="meta">Optional memorials: ' + esc(sel.optional.join("; ")) + "</p>" : "") + '<div class="row"><button class="ghost" id="cRead">' + ic("book") + ' Readings for this day</button></div>' + dayLinksHTML(sel, f, calSel) + '</div>' +
    subscribeHTML();
  root.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => { const [yy, mm, dd] = b.dataset.d.split("-").map(Number); calSel = Liturgy.U(yy, mm, dd); if(calSel.getUTCMonth() !== calMon.getUTCMonth()) calMon = Liturgy.U(yy, mm, 1); drawCal(root); });
  $("cPrev").onclick = () => { calMon = Liturgy.U(y, m, 1); drawCal(root); }; $("cNext").onclick = () => { calMon = Liturgy.U(y, m + 2, 1); drawCal(root); };
  $("cToday").onclick = () => { calSel = todayUTC(); calMon = Liturgy.U(calSel.getUTCFullYear(), calSel.getUTCMonth() + 1, 1); drawCal(root); };
  root.querySelector("#cRead").onclick = () => { RD_DATE = Liturgy.ymd(calSel); go("readings"); };
  bindFormChips(root);
  if(kind() === "ec") ecCal(root, start);
}
/* Byzantine Catholic view of the calendar page: grid and day card come from the Byzantine feed, not the Roman calendar */
async function ecCal(root, start){
  const how = window.melHow ? window.melHow() : "latin", melM = window.byzChurch && window.byzChurch() === "mel";
  const lead = root.querySelector(".lead"); if(lead) lead.textContent = melM ? "The Melkite calendar: Great Feasts, the Triodion and fasts computed in this app (Pascha by the " + (how === "julian" ? "Julian" : "Latin") + " date)" + (how === "julian" ? "" : ", with other commemorations from the shared Byzantine calendar") + ". Change this in Settings → Byzantine church." : "The Byzantine Catholic day by day (Ruthenian): feasts, tone and fasting from the church-year calendar of Byzantine Catholic Louisiana (Pascha by the Latin date). Days it doesn’t list use the dates computed in this app. Change this in Settings → Byzantine church.";
  root.querySelectorAll(".cal .dot, .cal .cls").forEach((x) => x.remove());
  const nameOf = (d, L) => L && L.length ? L[0].t : (window.melDay ? (window.melDay(d, how).filter((x) => !x.fast)[0] || {}).name : "") || "";
  root.querySelectorAll(".cal [data-d]").forEach((b) => { const [yy, mm, dd] = b.dataset.d.split("-").map(Number); const n = b.querySelector(".n"); n.textContent = nameOf(Liturgy.U(yy, mm, dd), null); });
  const cr = root.querySelector("#cRead"); const card = cr.closest(".card"); const roman = [...card.children].filter((x) => x !== card.querySelector(".kicker") && !x.contains(cr) && x.tagName !== "H2");
  roman.forEach((x) => { if(x.tagName !== "H2") x.remove(); });
  card.querySelector("h2").textContent = "…"; const kk = card.querySelector(".kicker"); kk.textContent = longDate(calSel) + " · " + window.byzLabel();
  const j = window.byzTitle ? await Promise.resolve(window.byzTitle(calSel)) : null;
  const L = j || null; card.querySelector("h2").textContent = nameOf(calSel, L) || "Byzantine Catholic";
  if(L && L.length > 1){ card.querySelector("h2").insertAdjacentHTML("afterend", '<p class="meta">' + L.slice(1).map((x) => esc(x.t)).join(" · ") + "</p>"); }
  if(window.byzFeed) window.byzFeed().then((feed) => { if(!feed) return; root.querySelectorAll(".cal [data-d]").forEach((b) => { const l = feed.days[b.dataset.d], n = b.querySelector(".n"); if(l && l.length && (!melM || (how !== "julian" && !n.textContent))) n.textContent = l[0].t; }); });
}
function dayLinksHTML(r, f, d){
  const base = document.baseURI.split("#")[0];
  const L = Liturgy.links(r, f, d, "").filter((x) => x[0] !== "Readings for this day");
  return '<div class="row" style="margin-top:10px;flex-wrap:wrap">' + L.map((x) => x[1][0] === "#" ? '<a class="ghost" href="' + esc(x[1]) + '">' + esc(x[0]) + "</a>" : '<a class="ghost" target="_blank" rel="noopener" href="' + esc(x[1]) + '">' + esc(x[0]) + " " + ic("external") + "</a>").join("") + "</div>";
}
function calUrl(fm, col){ return new URL("calendar/" + fm + "-" + col + ".ics", document.baseURI).href; }
function subscribeHTML(){
  if(kind() === "ec"){
    const u = "https://byzantineoutreachofacadiana-art.github.io/liturgy-music/calendar/church-year.ics", w = u.replace(/^https:/, "webcal:");
    return '<h2 style="margin-top:26px">' + ic("calsub") + ' Subscribe</h2><p class="lead">Add the Byzantine Catholic church year (feasts, tone, readings and fasting) to Google Calendar, Apple Calendar or Outlook. It stays up to date by itself.</p><details class="card" style="margin-top:12px"><summary><b>Byzantine Catholic church year</b></summary><div class="list" style="margin-top:8px"><div class="item" style="cursor:default">' + ic("calendar") + '<span><b>Every day</b><small>From Byzantine Catholic Louisiana (Ruthenian usage, Pascha by the Latin date). Updated by them; calendar apps refresh about once a day.</small></span><span class="go row"><a class="ghost" href="' + esc(w) + '">Subscribe</a><a class="ghost" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(w) + '">Google</a><button class="ghost" data-copy="' + esc(u) + '" aria-label="Copy link">' + ic("copy") + '</button></span></div></div><p class="meta">The two other calendars they publish (Byzantine Outreach of Acadiana and St. Nicholas of Myra) are parish schedules, so they aren’t included here. <a href="https://www.byzantinecatholiclouisiana.com/calendar.html" target="_blank" rel="noopener">See all ↗</a></p></details>' + (setTimeout(() => document.querySelectorAll("[data-copy]").forEach((b) => b.onclick = async () => { try{ await navigator.clipboard.writeText(b.dataset.copy); toast("Link copied"); }catch(e){ prompt("Copy this link:", b.dataset.copy); } }), 0), "");
  }
  const forms = S.show === "both" ? ["of", "ef"] : [S.show]; const local = /^(file:|http:\/\/(localhost|127\.))/.test(location.href);
  let h = '<h2 style="margin-top:26px">' + ic("calsub") + ' Subscribe</h2><p class="lead">Add the calendar to Google Calendar, Apple Calendar or Outlook — it stays up to date by itself. Color-specific feeds only contain the days of that liturgical color.</p>' +
    (local ? '<div class="note">These links only work once the site is online.</div>' : "");
  forms.forEach((fm) => {
    h += '<details class="card" style="margin-top:12px"><summary><b>' + formName(fm) + '</b></summary><div class="list" style="margin-top:8px">';
    ["all"].concat(COLORS).forEach((c) => { const u = calUrl(fm, c), w = u.replace(/^https?:/, "webcal:"); h += '<div class="item" style="cursor:default">' + (c === "all" ? ic("calendar") : dotc(c)) + "<span><b>" + (c === "all" ? "Every day (all colors)" : cap(c) + " days only") + '</b></span><span class="go row"><a class="ghost" href="' + esc(w) + '">Subscribe</a><a class="ghost" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(w) + '">Google</a><button class="ghost" data-copy="' + esc(u) + '" aria-label="Copy link">' + ic("copy") + "</button></span></div>"; });
    h += "</div></details>";
  });
  if(forms.includes("ef")) h += '<details class="card" style="margin-top:12px"><summary><b>Also: Joe Antognini’s Tridentine calendar</b></summary><p class="meta" style="margin-top:8px">The 1962 calendar this one is based on. The first feed is best for Google Calendar; the second for Apple/native calendars.</p><div class="row"><a class="ghost" href="webcal://joe-antognini.github.io/assets/ical/html_tridentine_calendar.ics">Subscribe (HTML links)</a><a class="ghost" href="webcal://joe-antognini.github.io/assets/ical/tridentine_calendar.ics">Subscribe (Apple/native)</a><a class="ghost" target="_blank" rel="noopener" href="https://joe-antognini.github.io/tridentine-calendar">About ' + ic("external") + "</a></div></details>";
  setTimeout(() => document.querySelectorAll("[data-copy]").forEach((b) => b.onclick = async () => { try{ await navigator.clipboard.writeText(b.dataset.copy); toast("Link copied"); }catch(e){ prompt("Copy this link:", b.dataset.copy); } }), 0);
  return h;
}

/* ---------- Daily readings ---------- */
const RAPI = "https://cpbjr.github.io/catholic-readings-api";
let RD_DATE = null;
const doUrl = (d) => "https://www.divinumofficium.com/cgi-bin/missa/missa.pl?date=" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()) + "-" + d.getUTCFullYear() + "&lang2=English&version=Rubrics%201960%20-%201960";
function loadDayOF(d){ const y = d.getUTCFullYear(), md = pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); return memo("rd" + y + md, async () => { try{ return await getJSON(RAPI + "/readings/" + y + "/" + md + ".json", { ms:10000 }); }catch(e){ const sn = await snap("readings"); const v = sn && sn.days && sn.days[y + "-" + md]; if(v){ v.__snap = sn.updated; return v; } throw e; } }).catch(() => null); }
function rankText(r, f){
  const l = r.label || "", M = { "I Class":"Class: 1st class", "II Class":"Class: 2nd class", "III Class":"Class: 3rd class", "IV Class":"Class: 4th class" };
  if(M[l]) return M[l]; if(l === "Commemoration") return "Class: Commemoration (simple)";
  if(l){ const n = f === "ef" ? 0 : precNo(r, l); return "Class: " + l + (n ? " · precedence no. " + n + " of 13" : ""); }
  if(f === "ef") return "Class: 4th class (ferial day)";
  const n = precNo(r, ""); return "Class: Weekday" + (n ? " · precedence no. " + n + " of 13" : "");
}
/* The 13 numbers of the Table of Liturgical Days (Universal Norms on the Liturgical Year and the General Calendar, no. 59), for the General Roman Calendar */
function precNo(r, l){
  const nm = r.name || "", se = r.season || "";
  if(/Holy Thursday|Good Friday|Holy Saturday|Easter Sunday|Resurrection|Paschal Triduum|Triduum/i.test(nm)) return 1;
  if(/Nativity of the Lord|Christmas|Epiphany|Ascension|Pentecost|Ash Wednesday/i.test(nm) && (l === "Solemnity" || /Ash Wednesday/.test(nm))) return 2;
  if(/Holy Week|Octave of Easter|within the Octave of Easter/i.test(nm + " " + se) && l !== "Memorial") return 2;
  if(l === "Sunday") return /Advent|Lent|Easter/i.test(se + " " + nm) ? 2 : 6;
  if(l === "Solemnity") return 3; if(l === "Feast of the Lord") return 5; if(l === "Feast") return 7;
  if(l === "Memorial") return 10; if(l === "Optional Memorial") return 12;
  if(!l){ if(/Lent/i.test(se)) return 9; if(/Octave of Christmas/i.test(nm)) return 9; if(/Advent/i.test(se) && r.date && /-12-(1[7-9]|2[0-4])$/.test(r.date)) return 9; return 13; }
  return 0;
}
const RLAB = [["firstReading","First Reading"],["psalm","Responsorial Psalm"],["secondReading","Second Reading"],["gospelAcclamation","Gospel Acclamation"],["gospel","Gospel"]];
const tlmStrip = (x) => String(x == null ? "" : x).replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
async function loadTlm(d){
  const dt = Liturgy.ymd(d); let mm = null;
  try{ mm = JSON.parse(await memo("mm" + dt, () => getText("data/tlm/" + dt + ".json", { direct:true, ms:8000 }))); if(mm && mm.length) return { mm:mm, saved:true }; }catch(e){}
  try{ mm = JSON.parse(await memo("mml" + dt, () => getText("https://www.missalemeum.com/en/api/v5/proper/" + dt, { ms:15000, check:(t) => /^\s*\[/.test(t) }))); if(Array.isArray(mm) && mm.length) return { mm:mm, saved:false }; }catch(e){}
  return null;
}
const tlmSec = (pr, re, not) => (pr.sections || []).filter((x) => re.test((x.id || "") + " " + (x.label || "")) && !(not && not.test((x.id || "") + " " + (x.label || ""))));
const tlmText = (sec) => (sec.body || []).map((row) => tlmStrip(Array.isArray(row) ? row[0] : row)).join("\n\n");
function snippet(t, n){ t = t.trim(); if(t.length <= n) return esc(t).replace(/\n/g, "<br>"); const cut = t.slice(0, n).replace(/\s+\S*$/, ""); return esc(cut).replace(/\n/g, "<br>") + " …"; }
function readingRefs(res){ return RLAB.map(([k, l]) => { const v = res[k] || (res.readings && res.readings[k]); if(!v) return null; const ref = typeof v === "string" ? v : (v.reference || v.citation || v.ref || ""); return ref && /\d/.test(ref) ? [l, ref] : null; }).filter(Boolean); }
function readingBlock(label, v){
  if(!v) return ""; let ref = typeof v === "string" ? "" : (v.reference || v.citation || v.ref || v.title || ""); let text = typeof v === "string" ? v : (v.text || v.content || v.body || "");
  /* some feeds give only the citation as a plain string: treat it as the reference so the text is loaded from the Bible on this site */
  if(!ref && /^\s*[1-3]?\s?[A-Za-z][A-Za-z .]*\s\d+[:.,]\d[\d\s,:;\-–.a-c]*$/.test(text) && text.length < 90){ ref = text; text = ""; }
  ref = String(ref).replace(/[–—]/g, "-").replace(/\.\s*$/, "").trim();
  const hasRef = ref && /\d/.test(ref);
  return '<details class="reader rdg" style="margin-bottom:14px"><summary style="cursor:pointer"><span class="kicker" style="display:inline">' + esc(label) + "</span>" + (ref ? ' <b>' + esc(ref) + "</b>" : "") + "</summary>" + (text ? '<div class="para">' + esc(text) + "</div>" : (hasRef ? '<div class="para rtext" data-pref="' + esc(ref) + '" data-k="' + esc(label) + '"><span class="meta">Loading the text…</span></div>' : "")) + (hasRef ? '<p><button class="ghost" data-ref="' + esc(ref) + '">' + ic("book") + " Read in the Bible</button></p>" : "") + "</details>";
}
/* full text of a reading, from the Douay-Rheims (the Mass lectionary's own translation is not freely licensed) */
async function passageText(ref, isPsalm){
  const segs = String(ref).replace(/\(.*?\)/g, "").split(";").map((x) => x.trim()).filter(Boolean); let book = null, out = [];
  for(const seg of segs){
    let m = seg.match(/^([1-3]?\s*[A-Za-z][A-Za-z.' ]*?)\s+(\d+)\s*(?::\s*(.*))?$/), ch, rest;
    if(m){ book = m[1].trim(); ch = +m[2]; rest = m[3] || ""; }
    else { m = seg.match(/^(\d+)\s*:\s*(.*)$/); if(!m || !book) continue; ch = +m[1]; rest = m[2]; }
    const p = parseRef(book + " 1"); if(!p) continue; const id = DRB_LOOKUP[p.nb]; if(!id) continue;
    const psalm = /^psalm/i.test(p.nb) || p.nb === "ps"; if(psalm && ch >= 10 && ch <= 147) ch -= 1;
    const r = await drbChapter(id, ch); let vs = r.verses.filter((v) => v.n != null);
    const ranges = []; let curCh = ch; String(rest).split(",").forEach((tok) => { tok = tok.trim(); if(!tok) return; const mm = tok.match(/^(?:(\d+)\s*:\s*)?(\d+)[a-z]*(?:\s*[-–]\s*(?:(\d+)\s*:\s*)?(\d+)[a-z]*)?$/i); if(mm){ ranges.push([+mm[2], +(mm[4] || mm[2])]); } });
    if(!psalm && ranges.length) vs = vs.filter((v) => ranges.some((q) => +v.n >= q[0] && +v.n <= q[1]));
    out.push(vs.map((v) => v.t).join(" "));
  }
  return out.join("\n\n");
}
function fillReadingText(root){
  root.querySelectorAll(".rtext").forEach(async (el) => {
    try{ let t = ""; try{ t = await passageText(el.dataset.pref); }catch(e){} if(!t){ const j = await getJSON("https://bible-api.com/" + encodeURIComponent(el.dataset.pref.replace(/\(.*?\)/g, "").trim()) + "?translation=kjv", { ms:12000 }); t = (j.verses || []).map((v) => v.text.trim()).join(" ") || String(j.text || "").trim(); el.dataset.alt = "1"; } if(!t) throw 0; el.innerHTML = esc(t).replace(/\n/g, "<br>") + '<div class="meta" style="margin-top:6px">' + (el.dataset.alt ? "King James text of this passage (backup source)" : "Douay-Rheims text of this passage") + (/psalm/i.test(el.dataset.k) ? " (Psalm numbering follows the Vulgate, and the whole psalm is shown)" : "") + ".</div>"; }
    catch(e){ el.innerHTML = '<span class="meta">The full text couldn’t be loaded here. Use “Read in the Bible”.</span>'; }
  });
}

/* Liturgy of the Hours: links only (the text of the Hours is copyrighted; Universalis publishes each day free on its web site) */
function hoursCard(d, f, iso){
  const HRS = [["Office of Readings", "A long reading from Scripture and the Fathers, any time of day."], ["Morning Prayer (Lauds)", "At the start of the day."], ["Daytime Prayer (Terce, Sext, None)", "Mid-morning, noon or mid-afternoon: pray one."], ["Evening Prayer (Vespers)", "At the end of the day's work."], ["Night Prayer (Compline)", "Last thing at night."]];
  const hr = new Date().getHours(), now = hr < 5 ? 4 : hr < 9 ? 1 : hr < 16 ? 2 : hr < 20 ? 3 : 4;
  const ymd = iso.replace(/-/g, "");
  if(f === "ef") return '<div class="card" style="margin-top:16px"><div class="kicker">Liturgy of the Hours</div><h3>The Divine Office (Traditional)</h3><p class="meta">Matins, Lauds, Prime, Terce, Sext, None, Vespers and Compline for this date can be prayed in English or Latin under <a href="#prayers">Prayers &rarr; The Divine Office</a>.</p></div>';
  return '<div class="card" style="margin-top:16px"><div class="kicker">Liturgy of the Hours</div><h3>The Church\u2019s daily prayer</h3><p class="meta">Psalms, readings and prayers for each part of the day. The text is copyrighted, so each hour opens on Universalis, which publishes every day free.</p><div class="list">' +
    HRS.map((x, i) => '<a class="item" target="_blank" rel="noopener" href="https://universalis.com/USA/' + ymd + '/today.htm"><span><b>' + esc(x[0]) + (i === now ? ' <span class="chip" style="cursor:default">Now</span>' : "") + "</b><small>" + esc(x[1]) + '</small></span><span class="go">' + ic("external") + "</span></a>").join("") + '</div><p class="meta">Universalis shows today, yesterday and the week ahead. For the Traditional Latin Hours, choose the Traditional Latin Mass above.</p></div>';
}
inits.readings = async () => {
  const root = $("p-readings"); const dt = RD_DATE ? RD_DATE : Liturgy.ymd(todayUTC()); RD_DATE = null; const [yy, mm, dd] = dt.split("-").map(Number); const d = Liturgy.U(yy, mm, dd); const f = form(); const r = dayInfo(d, f);
  root.innerHTML = '<h1>Daily Readings</h1><p class="lead">The Mass of the day — in the Ordinary Form, or the Traditional Latin Mass (1962).</p>' + formToggleChips() +
    '<div class="field"><input class="f" type="date" id="rdDate" value="' + dt + '" style="max-width:200px" aria-label="Date"><button class="ghost" id="rdToday">Today</button></div>' +
    '<div class="card" style="margin-bottom:16px"><div class="kicker">' + longDate(d) + " · " + formName(f) + "</div><h2>" + dotc(r.color) + " " + esc(r.name) + '</h2><div class="meta">' + esc(cap(r.color)) + " · <b>" + esc(rankText(r, f)) + "</b>" + "</div></div><div id=\"rdOut\"><div class=\"empty\">Loading…</div></div>";
  bindFormChips(root);
  if(kind() !== "ec") root.insertAdjacentHTML("beforeend", hoursCard(d, f, dt));
  if(kind() === "ec" && window.byzDayCard){
    const card = root.querySelector(".card"); const kk = card.querySelector(".kicker"); kk.textContent = longDate(d) + " · " + window.byzLabel(); const mt = card.querySelector(".meta"); if(mt) mt.textContent = "";
    window.byzTitle(d).then((L) => { if(L){ card.querySelector("h2").textContent = L[0].t; if(mt) mt.textContent = L.slice(1).map((x) => x.t).join(" · "); } else card.querySelector("h2").textContent = "Byzantine Catholic"; });
    window.byzDayCard(d, $("rdOut"), true); return;
  }
  $("rdDate").onchange = () => { RD_DATE = $("rdDate").value; inits.readings(); }; $("rdToday").onclick = () => { RD_DATE = Liturgy.ymd(todayUTC()); inits.readings(); };
  const out = $("rdOut");
  if(f === "of"){
    const res = await loadDayOF(d);
    if(!res){ out.innerHTML = '<div class="err">The readings feed isn’t reachable right now. <a href="https://bible.usccb.org/bible/readings/' + pad(mm) + pad(dd) + String(yy).slice(2) + '.cfm" target="_blank" rel="noopener">Read today’s readings on USCCB ↗</a></div>'; return; }
    out.innerHTML = RLAB.map(([k, l]) => readingBlock(l, res[k] || (res.readings && res.readings[k]))).join("") || '<div class="err">No readings found for this date.</div>';
    fillReadingText(out);
    out.insertAdjacentHTML("beforeend", '<p class="meta">Readings feed: catholic-readings-api' + (res.__snap ? " (saved copy from " + fmtDate(Date.parse(res.__snap)) + ")" : "") + '. Scripture text copyright belongs to its translators; tap “Read in the Bible” for public-domain translations.</p>');
  } else {
    out.innerHTML = '<div class="empty">Loading the Traditional Mass propers…</div>';
    const MMU = "https://www.missalemeum.com/en/api/v5/proper/" + dt;
    const links = '<p class="row" style="flex-wrap:wrap"><a class="primary" target="_blank" rel="noopener" href="' + doUrl(d) + '">' + ic("external") + ' Divinum Officium</a><a class="ghost" target="_blank" rel="noopener" href="https://www.missalemeum.com/en/calendar/' + dt + '">Missale Meum ' + ic("external") + '</a></p>';
    const tl = await loadTlm(d); const mm = tl && tl.mm, saved = tl && tl.saved;
    if(Array.isArray(mm) && mm.length){
      const strip = (x) => String(x == null ? "" : x).replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
      const lat = load("sa_tlmlat") === "1";
      const one = (pr) => { const i = pr.info || {}; return '<div class="card" style="margin-bottom:12px"><h3>' + esc(strip(i.title || "")) + '</h3><div class="meta">' + esc(strip([i.tempora, i.description].filter(Boolean).join(" · "))) + "</div></div>" +
        (pr.sections || []).map((sec) => '<div class="reader" style="margin-bottom:14px"><div class="kicker">' + esc(strip(sec.label || sec.id || "")) + "</div>" + (sec.body || []).map((row) => { const v = Array.isArray(row) ? row[0] : row, l = Array.isArray(row) ? row[1] : ""; return '<div class="para">' + esc(strip(v)).replace(/\n/g, "<br>") + "</div>" + (lat && l ? '<div class="para" lang="la" style="font-style:italic;opacity:.8">' + esc(strip(l)).replace(/\n/g, "<br>") + "</div>" : ""); }).join("") + "</div>").join(""); };
      out.innerHTML = '<div class="row" style="margin-bottom:10px"><label class="sw" style="gap:8px"><input type="checkbox" id="tlmLat"' + (lat ? " checked" : "") + '> Show Latin with the English</label></div>' + one(mm[0]) + (mm.length > 1 ? '<details class="card" style="margin-bottom:12px"><summary><b>Other Masses listed for this day (' + (mm.length - 1) + ')</b></summary>' + mm.slice(1).map(one).join("") + '</details>' : "") + links + '<p class="meta">Mass propers (1962 Missal) from Missale Meum, built on the open-source Divinum Officium texts' + (saved ? " (saved copy)" : "") + ". Scripture is the Douay-Rheims.</p>";
      $("tlmLat").onchange = () => { store("sa_tlmlat", $("tlmLat").checked ? "1" : "0"); inits.readings(); };
    } else {
    let html = null;
    try{ html = await memo("tlm" + dt, () => getText("data/tlm/" + dt + ".html", { direct:true, ms:8000 })); if(html && html.length < 2000) html = null; }catch(e){}
    if(!html){ try{ html = await memo("do" + dt, () => getText(doUrl(d), { ms:20000, check:(t) => !/just a moment|cf-browser-verification|challenge-platform/i.test(t.slice(0, 3000)) })); }catch(e){} }
    if(!html){ out.innerHTML = '<div class="err">The Traditional Mass propers couldn’t be loaded here. Divinum Officium doesn’t allow other websites to read it, and the backup source didn’t answer either. Open either site below; they always work in your own browser.</div>' + links; return; }
    const doc = new DOMParser().parseFromString(html, "text/html"); doc.querySelectorAll("form,script,style,select,input,a[href^='#']").forEach((e) => e.remove());
    const text = (doc.body.innerText || doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
    const pick = (a, b) => { const i = text.indexOf(a); if(i < 0) return ""; const j = b ? text.indexOf(b, i + a.length) : -1; return text.slice(i, j > i ? j : i + 2500).trim(); };
    const ep = pick("Lectio", "Graduale") || pick("Epistola", "Graduale"), go_ = pick("Evangelium", "Offertorium");
    out.innerHTML = (ep || go_ ? [["Epistle", ep], ["Gospel", go_]].filter((x) => x[1]).map((x) => '<div class="reader" style="margin-bottom:14px"><div class="kicker">' + x[0] + '</div><div class="para">' + esc(x[1].slice(0, 5000)) + "</div></div>").join("") : '<div class="reader"><div class="para">' + esc(text.slice(0, 6000)) + "</div></div>") + links;
    }
  }
  out.querySelectorAll("[data-ref]").forEach((b) => b.onclick = () => go("bible", b.dataset.ref));
};
inits.home = (force) => { if(!$("p-home").dataset.f || force || $("p-home").dataset.f !== form() + S.engine){ $("p-home").dataset.f = form() + S.engine; homeInit(); applyIcon(); } };
