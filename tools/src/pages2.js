/* ===================== Saints, Shopping, Articles, Hub, Settings ===================== */
const NAV_STOP = /\b(st|ss|sts|saint|saints|blessed|bl|the|of|and|feast|our|lady|holy|pope|de|di|la|von)\b/g;
const nwords = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(NAV_STOP, " ").split(/\s+/).filter((w) => w.length > 2);
function bestMatch(items, name){
  const q = nwords(name); if(!q.length) return null; let best = null, bs = 1e9;
  items.forEach((it) => { const h = " " + nwords(it.name).join(" ") + " "; if(q.every((w) => h.indexOf(w) >= 0)){ const sc = h.length; if(sc < bs){ bs = sc; best = it; } } });
  return best;
}
function feastChips(name){
  let f = Liturgy.feastsFor(String(name).replace(/^Feast of\s+/i, ""), 8); if(S.show !== "both") f = f.filter((x) => x.form === S.show);
  const seen = new Set(); f = f.filter((x) => { const k = x.form + x.date; if(seen.has(k)) return false; seen.add(k); return true; });
  return f.map((x) => '<span class="chip" style="cursor:default" title="' + esc(x.name + " — " + x.label) + '">' + dotc(x.color) + " " + (x.form === "of" ? "New" : "TLM 1962") + ": " + x.date + "</span>").join("");
}
const SA = { page:"saints", src:"fe", q:"", sort:load("sa_saSort") || "today" };
/* ---------- Saints data: static snapshot first, live refresh optional, built-in calendar as the last resort ---------- */
const SAINTDATA = { source:"", updated:"", errors:[], items:null };
const sErr = (stage, kind, msg) => { const e = { stage, kind, msg:String(msg).slice(0, 220) }; SAINTDATA.errors.push(e); try{ console.warn("[saints] " + stage + " — " + kind + ": " + e.msg); }catch(_){} };
async function loadSaintSnapshot(){
  let r; try{ r = await fetch("data/fe-saints.json", { cache:"no-cache" }); }catch(e){ sErr("snapshot", "network", "could not request data/fe-saints.json (" + e.message + ")"); return null; }
  if(!r.ok){ sErr("snapshot", "http", "data/fe-saints.json answered HTTP " + r.status + (r.status === 404 ? " — the GitHub Action has not published it yet (Actions → Refresh data → Run workflow)" : "")); return null; }
  let j; try{ j = await r.json(); }catch(e){ sErr("snapshot", "invalid-json", "data/fe-saints.json is not valid JSON"); return null; }
  if(!j || !Array.isArray(j.items) || j.items.length < 20){ sErr("snapshot", "empty", "data/fe-saints.json has " + (j && j.items ? j.items.length : 0) + " entries"); return null; }
  SAINTDATA.updated = j.updated || ""; return j.items;
}
/* ---------- My Catholic Life (mycatholic.life/saints): saved directory first, live page as a fallback ---------- */
const MLS = { items:null };
const ML_URL = "https://mycatholic.life/saints/";
async function loadMlSaints(refresh){
  if(MLS.items && !refresh) return MLS.items;
  if(!refresh){
    let r; try{ r = await fetch("data/ml-saints.json", { cache:"no-cache" }); }catch(e){ sErr("my catholic life snapshot", "network", e.message); r = null; }
    if(r && !r.ok) sErr("my catholic life snapshot", "http", "data/ml-saints.json answered HTTP " + r.status + (r.status === 404 ? " — run Actions → Refresh data" : ""));
    if(r && r.ok){ try{ const j = await r.json(); if(j && Array.isArray(j.items) && j.items.length > 50){ MLS.items = j.items; MLS.updated = j.updated || ""; MLS.source = "snapshot"; return MLS.items; } sErr("my catholic life snapshot", "empty", "too few entries"); }catch(e){ sErr("my catholic life snapshot", "invalid-json", e.message); } }
    try{ const c = JSON.parse(localStorage.getItem("sa_ml") || "{}"); if(c.items && c.items.length > 50){ MLS.items = c.items; MLS.updated = new Date(c.t).toISOString(); MLS.source = "cache"; return MLS.items; } }catch(_){}
  }
  let html; try{ html = await getText(ML_URL, { ms:30000 }); }catch(e){ sErr("my catholic life live", "network", e.message); throw e; }
  const items = parseMlSaints(html, ML_URL); if(items.length < 50){ sErr("my catholic life live", "parser", "page loaded but only " + items.length + " saints recognised"); throw new Error("parser"); }
  MLS.items = items; MLS.updated = new Date().toISOString(); MLS.source = "live"; try{ localStorage.setItem("sa_ml", JSON.stringify({ t:Date.now(), items })); }catch(_){} return items;
}
/* ---------- The FishEaters saints database (data/fe-saints-db.json) ---------- */
async function loadFeDb(){
  if(SAINTDATA.db !== undefined) return SAINTDATA.db;
  let r; try{ r = await fetch("data/fe-saints-db.json", { cache:"no-cache" }); }catch(e){ sErr("saints database", "network", e.message); r = null; }
  if(r && !r.ok) sErr("saints database", "http", "data/fe-saints-db.json answered HTTP " + r.status + (r.status === 404 ? " — run Actions → Refresh data" : ""));
  if(r && r.ok){ try{ const j = await r.json(); if(j && Array.isArray(j.items) && j.items.length >= 100){ SAINTDATA.dbUpdated = j.updated || ""; try{ localStorage.setItem("sa_fedb", JSON.stringify({ t:Date.now(), items:j.items })); }catch(_){} return SAINTDATA.db = j.items; } sErr("saints database", "empty", "too few saints in the file"); }catch(e){ sErr("saints database", "invalid-json", e.message); } }
  try{ const c = JSON.parse(localStorage.getItem("sa_fedb") || "{}"); if(c.items && c.items.length >= 100){ SAINTDATA.dbUpdated = new Date(c.t).toISOString(); return SAINTDATA.db = c.items; } }catch(_){}
  return SAINTDATA.db = null;
}
/* Gives every card its FishEaters record (rank, colour, Mass, patronage, symbols, relics, page links); saints only FishEaters has get their own card. */
function attachDb(cards, db){
  if(!db || !db.length) return cards;
  db.forEach((d) => {
    const kd = d.key || parseMD(d.date), cw = coreW(d.name), has = (c) => { const cc = coreW(c.name), fc = c.feName ? coreW(c.feName) : []; return cw.length && (cw.every((w) => cc.indexOf(w) >= 0 || fc.indexOf(w) >= 0)); };
    const hit = cards.find((c) => !c.db && has(c) && (!kd || c.key === kd)) || cards.find((c) => !c.db && kd && c.key === kd && cw.some((w) => coreW(c.name).indexOf(w) >= 0)) || (cw.length >= 2 || !kd ? cards.find((c) => !c.db && has(c)) : null);
    if(hit){ hit.db = d; if(!hit.href && d.pages && d.pages[0]) hit.href = d.pages[0].u; }
    else cards.push({ name:d.name, date:d.date, key:kd || feastKey(d.name), href:d.pages && d.pages[0] ? d.pages[0].u : "", fe:true, db:d });
  });
  return cards;
}
const dbFacts = (d) => { if(!d) return ""; const rows = [["Rank", d.rank], ["Vestment colour", d.color], ["Mass", d.mass], ["Patronage", d.patronage], ["Symbols", d.symbols], ["Relics", d.relics], ["Feast", d.feast], ["Also known as", d.aka], ["Invoked", d.invoked]].filter((x) => x[1]); const pg = (d.pages || []).map((p) => '<a href="' + esc(edHttp(p.u) || "#") + '" target="_blank" rel="noopener">' + esc(p.t) + " ↗</a>").join(" · ");
  if(!rows.length && !pg) return ""; return '<div class="note factbox"><b>FishEaters saint record</b><ul style="margin:6px 0 0;padding-left:18px">' + rows.map((x) => "<li><b>" + x[0] + ":</b> " + esc(x[1]) + "</li>").join("") + "</ul>" + (pg ? '<p class="meta" style="margin:6px 0 0">' + pg + "</p>" : "") + "</div>"; };
/* The saints list is built into the site: both General Calendars give every saint a name and a date, so the page never depends on another website to appear. */
const SROLE = new Set("martyr martyrs protomartyr first virgin virgins bishop bishops doctor pope confessor abbot abbess king queen emperor empress hermit monk nun missionary priest deacon apostle apostles evangelist widow religious founder memorial optional solemnity feast great holy blessed".split(" "));
const coreW = (s2) => nwords(s2).filter((w) => !SROLE.has(w));
function parseMD(str){
  const M = "jan feb mar apr may jun jul aug sep oct nov dec".split(" "); str = String(str || "");
  let m = str.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/i); if(m) return (M.indexOf(m[1].toLowerCase()) + 1) * 100 + +m[2];
  m = str.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i); return m ? (M.indexOf(m[2].toLowerCase()) + 1) * 100 + +m[1] : 0;
}
function feastKey(name){ try{ const f = Liturgy.feastsFor(String(name).replace(/^Feast of\s+/i, ""), 6); const pick = f.find((x) => x.form === form()) || f[0]; return pick ? parseMD(pick.date) : 0; }catch(e){ return 0; } }
function calendarSaints(){
  const out = [], seen = new Set(), MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  ["of", "ef"].forEach((f) => ((Liturgy.DATA[f] || {}).list || []).forEach((e) => {
    if(/^(vigil|the (lord|most holy|nativity of the lord)|sunday)/i.test(e.name) || /^(Epiphany|Ascension|Pentecost|Holy Family|Trinity)/i.test(e.name)) return;
    const k = e.name.toLowerCase().replace(/\s*\(.*?\)/g, ""), k2 = e.m * 100 + e.d + "|" + coreW(e.name).join(" "); if(seen.has(k) || seen.has(k2)) return; seen.add(k); seen.add(k2); out.push({ name:e.name, date:MO[e.m - 1] + " " + e.d, key:e.m * 100 + e.d, href:"" }); }));
  return out;
}
/* Attach the saved FishEaters links to the built-in list (by name and date); anything FishEaters has that the calendars don't is added too. */
function mergeSaints(cal, fe){
  const out = cal.map((c) => Object.assign({}, c));
  (fe || []).forEach((x) => {
    const kx = parseMD(x.date), cw = coreW(x.name), has = (c) => { const cc = coreW(c.name); return cw.length && cw.every((w) => cc.indexOf(w) >= 0); };
    const hit = out.find((c) => !c.fe && has(c) && (!kx || c.key === kx)) || out.find((c) => !c.fe && kx && c.key === kx && cw.some((w) => coreW(c.name).indexOf(w) >= 0)) || (cw.length >= 2 || !kx ? out.find((c) => !c.fe && has(c)) : null);
    if(hit){ hit.fe = true; if(x.href && !hit.href) hit.href = x.href; hit.feName = x.name; }
    else out.push({ name:x.name, date:x.date, key:kx || feastKey(x.name), href:x.href || "", fe:true });
  });
  return out;
}
/* Finding a saved saint again from a name written differently (calendar says “St. Stephen, the First Martyr”, FishEaters says “St. Stephen, Protomartyr”). */
const dbFor = (name) => SAINTDATA.db ? savedMatch(SAINTDATA.db, name) : null;
function savedMatch(items, name){
  const a = bestMatch(items, name); if(a) return a;
  const cw = coreW(name); if(!cw.length) return null;
  const all = items.filter((it) => { const c = coreW(it.name); return cw.every((w) => c.indexOf(w) >= 0); }).sort((x, y) => x.name.length - y.name.length); if(all[0]) return all[0];
  let keys = []; try{ keys = Liturgy.feastsFor(String(name).replace(/^Feast of\s+/i, ""), 8).map((x) => parseMD(x.date)); }catch(e){}
  return items.filter((it) => { const k = parseMD(it.date); return k && keys.indexOf(k) >= 0 && cw.some((w) => coreW(it.name).indexOf(w) >= 0); })[0] || null;
}
async function liveSanctoralAll(){
  const reasons = [], all = [];
  const grab = async (label, url, parse, min) => { let html; try{ html = await getText(url, { ms:30000 }); }catch(e){ sErr("live " + label, /HTTP \d+/.test(e.message) ? "http" : "network", e.message); return; }
    let items = []; try{ items = parse(html); }catch(e){ sErr("live " + label, "parser", e.message); return; }
    if(items.length < min){ sErr("live " + label, "parser", "page loaded (" + html.length + " bytes) but only " + items.length + " entries were recognised — FishEaters may have changed its layout"); return; } items.forEach((x) => all.push(x)); };
  await grab("sanctoral", FE + "sanctoral.html", parseSanctoral, 20);
  await grab("customs", FE + "customs.html", (h) => parseCustoms(h, FE), 3);
  if(all.length < 20) throw new Error("live FishEaters pages unavailable: " + SAINTDATA.errors.slice(-2).map((e) => e.stage + " " + e.kind).join(", "));
  try{ localStorage.setItem("sa_fesaints2", JSON.stringify({ t:Date.now(), items:all })); }catch(_){} return all;
}
async function loadFESaints(refresh){
  if(SAINTDATA.items && !refresh) return SAINTDATA.items;
  let fe = null, src = "calendar";
  if(refresh){ SAINTDATA.errors = []; fe = await liveSanctoralAll(); src = "live"; SAINTDATA.updated = new Date().toISOString(); }
  else {
    SAINTDATA.errors = []; fe = await loadSaintSnapshot(); src = fe ? "snapshot" : "";
    if(!fe){ try{ const c = JSON.parse(localStorage.getItem("sa_fesaints2") || "{}"); if(c.items && c.items.length > 20){ fe = c.items; src = "cache"; SAINTDATA.updated = new Date(c.t).toISOString(); } }catch(_){} }
    if(!fe) src = "calendar";
  }
  const db = await loadFeDb(); SAINTDATA.items = attachDb(mergeSaints(calendarSaints(), fe), db); SAINTDATA.source = src; return SAINTDATA.items;
}
const loadFESanctoral = loadFESaints, loadFECustoms = loadFESaints;
async function loadNALetter(l){ return memo("na" + l, async () => { const html = await getText("https://www.newadvent.org/cathen/" + l + ".htm", { ms:25000 }); const doc = new DOMParser().parseFromString(html, "text/html"); const out = []; doc.querySelectorAll("a[href]").forEach((a) => { const h = a.getAttribute("href"); if(/^\d{5}[a-z]\.htm$/.test(h)) out.push({ name:a.textContent.replace(/\s+/g, " ").trim(), href:"https://www.newadvent.org/cathen/" + h }); }); return out; }); }
async function searchNA(q){
  const w = q.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((x) => x.length > 1 && !/^(st|saint|of|the)$/.test(x)); if(!w.length) return [];
  const letters = [...new Set(w.map((x) => x[0]))].slice(0, 3); const lists = await Promise.all(letters.map((l) => loadNALetter(l).catch(() => [])));
  const seen = new Set(); return [].concat(...lists).filter((it) => { if(seen.has(it.href)) return false; seen.add(it.href); const t = it.name.toLowerCase(); return w.every((x) => t.includes(x)); }).slice(0, 60);
}
async function showSaintPage(title, url, srcName, sel){
  const v = $("saintView"); $("p-saints").classList.add("reading"); v.innerHTML = '<div class="empty">Loading ' + esc(title) + "…</div>"; v.scrollIntoView({ block:"start" });
  const html = await getText(url, { ms:25000 }); const body = clean(mainOf(html, sel), url); const ep = String(html).match(/spreaker\.com\/player\?[^"'<>]*?episode_id=(\d+)/i); const audio = ep ? '<div class="note" style="margin:10px 0"><b>Listen</b> — audio from the “Saints &amp; Feasts of the Liturgical Year” podcast<iframe title="Audio" src="https://widget.spreaker.com/player?episode_id=' + ep[1] + '&amp;theme=light&amp;playlist=false" width="100%" height="200" frameborder="0" loading="lazy" style="margin-top:8px;border:0"></iframe></div>' : "";
  if(body.replace(/<[^>]+>/g, "").trim().length < 200) throw new Error("short");
  v.innerHTML = '<p><button class="ghost" id="svBack">' + ic("prev") + ' Back to saints</button></p><div class="reader"><div class="kicker">' + ic("star") + esc(srcName) + "</div><h2>" + esc(title) + '</h2><div class="row" style="margin-bottom:10px">' + feastChips(title) + "</div>" + dbFacts(dbFor(title)) + audio + body + '<p class="meta">Shown here for reading; all rights remain with ' + esc(srcName) + '. <a href="' + esc(url) + '" target="_blank" rel="noopener">Open the original ↗</a></p><p class="row"><button class="ghost" id="svShare">' + ic("share") + " Share</button></p></div>";
  $("svBack").onclick = () => { v.innerHTML = ""; $("p-saints").classList.remove("reading"); }; $("svShare").onclick = () => share(title, title + " — Saints", "saint:" + encodeURIComponent(title));
}
function nameVariants(name){
  const out = [name]; const add = (x) => { x = String(x).replace(/\s+/g, " ").trim(); if(x.length > 2 && out.indexOf(x) < 0) out.push(x); };
  const a = name.replace(/\(.*?\)/g, " "); add(a); const b = a.split(",")[0]; add(b);
  const c = b.replace(/\b(feast|solemnity|commemoration|memorial|octave day|octave|vigil|of the|of our lord|of our lady|of|our lord|our lady|the)\b/gi, " "); add(c);
  const d = b.replace(/^(feast|solemnity|commemoration)\s+of\s+(the\s+)?/i, "").replace(/\s+of\s+our\s+(lord|lady)\b.*$/i, ""); add(d);
  const e = d.replace(/^(st|saint|ss|sts)\.?\s+/i, ""); add(e);
  return out;
}
async function openSaint(name, pref, direct){
  const v = $("saintView"); $("p-saints").classList.add("reading"); v.innerHTML = '<div class="empty">Finding “' + esc(name) + "”…</div>"; v.scrollIntoView({ block:"start" });
  const order = pref === "na" ? ["na", "fe", "ml"] : pref === "ml" ? ["ml", "fe", "na"] : ["fe", "ml", "na"]; const why = [];
  for(const s of order){
    try{
      if(s === "fe" && !isMuted(FE)){ const hit = direct && direct.href ? direct : savedMatch((await loadFESaints()).filter((x) => x.href), name); if(hit && hit.href){ await showSaintPage(hit.feName || hit.name, hit.href, "FishEaters", []); return; } }
      if(s === "ml" && !isMuted("https://mycatholic.life")){ let hit = direct && direct.href && /mycatholic\.life/.test(direct.href) ? direct : null; if(!hit){ try{ hit = savedMatch(await loadMlSaints(), name); }catch(e){ hit = null; } } if(hit){ await showSaintPage(hit.name, hit.u || hit.href, "My Catholic Life", [".entry-content", "article", "main"]); return; } }
      if(s === "na" && !isMuted("https://www.newadvent.org")){ let hit = direct && direct.href && /newadvent/.test(direct.href) ? direct : null; if(!hit){ for(const v2 of nameVariants(name)){ hit = bestMatch(await searchNA(v2), v2); if(hit) break; } } if(hit){ await showSaintPage(hit.name, hit.href, "New Advent (Catholic Encyclopedia)", ["#springfield2", ".entry-content"]); return; } }
    }catch(e){ const m = String((e && e.message) || e); why.push((s === "fe" ? "FishEaters" : s === "ml" ? "My Catholic Life" : "New Advent") + ": " + (m === "short" ? "the page loaded but had no readable article text" : m)); try{ console.warn("[saints] " + s + " article failed for " + name + ": " + m); }catch(_){} }
  }
  v.innerHTML = '<p><button class="ghost" id="svBack2">' + ic("prev") + ' Back to saints</button></p>' + dbFacts(dbFor(name)) + '<div class="err">I couldn’t load an article for “' + esc(name) + '” inside the site (the source may block reading, or has no page under that name). <div class="row" style="margin-top:8px"><button class="ghost" id="svWeb">Search the web for it ↗</button><a class="ghost" target="_blank" rel="noopener" href="https://www.newadvent.org/cathen/">New Advent index ↗</a><a class="ghost" target="_blank" rel="noopener" href="' + FE + 'customs.html">FishEaters calendar ↗</a></div>' + (why.length ? '<details style="margin-top:8px"><summary>What went wrong</summary><ul>' + why.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul></details>" : "") + "</div>";
  $("svBack2").onclick = () => { v.innerHTML = ""; $("p-saints").classList.remove("reading"); }; $("svWeb").onclick = () => webSearch("Saint " + name.replace(/^St\.?\s*/, "") + " life biography");
}
const saintCardHTML = (c, i) => { const fc = feastChips(c.name), d = c.db; return '<div class="card"><h3>' + esc(c.name) + "</h3>" + (c.sub ? '<div class="meta">' + esc(c.sub) + "</div>" : "") + (d && d.symbols ? '<div class="meta">Symbols: ' + esc(d.symbols.replace(/[.;\s]+$/, "")) + "</div>" : "") + '<div class="chips">' + (fc || (c.date ? '<span class="chip" style="cursor:default">' + esc(c.date) + "</span>" : "")) + (d && (d.rank || d.color) ? '<span class="chip" style="cursor:default">' + esc([d.rank, d.color].filter(Boolean).join(" · ")) + "</span>" : "") + (c.full ? '<span class="chip" style="cursor:default">Full reflection + audio</span>' : c.href ? '<span class="chip" style="cursor:default">Saved page</span>' : "") + '</div><div class="row"><button class="primary" data-o="' + i + '">' + ic("docs") + ' Read here</button><button class="ghost" data-w="' + i + '">' + ic("external") + " Web</button></div></div>"; };
async function drawSaints(){
  const MCL = false; const root = $("p-saints"); root.classList.remove("reading"); const q = SA.q.trim();
  root.innerHTML = (MCL ? '<h1>My Catholic Life</h1><p class="lead">Saints A–Z from <a href="https://mycatholic.life/saints/" target="_blank" rel="noopener">mycatholic.life</a>. Saints marked “Full reflection + audio” have a longer reflection and often a recording.</p>' : '<h1>Saints</h1><p class="lead">Search saints and read about them here. Every card shows the feast day in the New calendar and the Traditional 1962 calendar.</p><p class="meta">Also: <a href="https://generator.tinysaints.com/generator" target="_blank" rel="noopener">Tiny Saints generator ↗</a></p>') +
    (MCL ? "" : '<div class="chips"><button class="chip" data-s="fe" aria-pressed="' + (SA.src === "fe") + '">FishEaters</button><button class="chip" data-s="ml" aria-pressed="' + (SA.src === "ml") + '">My Catholic Life</button><button class="chip" data-s="na" aria-pressed="' + (SA.src === "na") + '">New Advent</button></div>') +
    '<form class="field" id="saForm"><input class="f" id="saQ" value="' + esc(SA.q) + '" placeholder="' + (SA.src === "na" ? "Name of a saint (Catholic Encyclopedia)" : SA.src === "ml" ? "Search My Catholic Life saints" : "Search saints and feasts") + '" aria-label="Search saints"><button class="primary" type="submit">' + ic("search") + " Search</button>" + (SA.src === "fe" ? '<select class="f" id="saSort" style="max-width:210px" aria-label="Sort saints"><option value="cal">Order: calendar (January first)</option><option value="today">Order: calendar, starting today</option><option value="az">Order: A to Z</option><option value="patron">Order: patron saints first</option></select>' : "") + "</form><div id=\"saintView\"></div><div id=\"saList\" style=\"margin-top:14px\"></div>";
  root.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { SA.src = b.dataset.s; drawSaints(); });
  $("saForm").onsubmit = (e) => { e.preventDefault(); SA.q = $("saQ").value; fillSaintList(); };
  $("saQ").oninput = () => { clearTimeout(SA.t); SA.t = setTimeout(() => { SA.q = $("saQ").value; fillSaintList(); }, 200); };
  if($("saSort")){ $("saSort").value = SA.sort; $("saSort").onchange = () => { SA.sort = $("saSort").value; store("sa_saSort", SA.sort); fillSaintList(); }; }
  fillSaintList();
}
async function fillSaintList(){
  const box = $("saList"); if(!box) return; const q = SA.q.trim().toLowerCase(); let cards = [];
  const bind = (cs) => { box.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => openSaint(cs[+b.dataset.o].name, SA.src === "na" ? "na" : SA.src === "ml" ? "ml" : "fe", cs[+b.dataset.o])); box.querySelectorAll("[data-w]").forEach((b) => b.onclick = () => webSearch("Saint " + cs[+b.dataset.w].name.replace(/^(St\.?|Saint|Feast of)\s*/i, "") + " biography")); };
  if(SA.src === "fe"){
    box.innerHTML = '<div class="empty">Loading the saints…</div>';
    const muted = isMuted(FE); const items = await loadFESaints(); cards = items.map((x) => ({ name:x.name, date:x.date, key:x.key || parseMD(x.date) || feastKey(x.name), href:muted ? "" : x.href, feName:x.feName, db:x.db, sub:patronOf(x.name) ? "Patron of " + patronOf(x.name) : x.db && x.db.patronage ? "Patronage: " + x.db.patronage.replace(/[.;\s]+$/, "") : "" })).filter((x) => !q || fz(q, x.name + " " + x.sub));
    const kn = (c) => c.key || 99999; const t = todayUTC(); const tk = (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); const rot = (c) => { const k = kn(c); return k === 99999 ? k : k >= tk ? k - tk : k - tk + 1300; };
    const byName = (a, b) => fzNorm(a.name).localeCompare(fzNorm(b.name));
    if(SA.sort === "az") cards.sort(byName); else if(SA.sort === "patron") cards.sort((a, b) => (!!b.sub - !!a.sub) || (kn(a) - kn(b)) || byName(a, b)); else if(SA.sort === "today") cards.sort((a, b) => (rot(a) - rot(b)) || byName(a, b)); else cards.sort((a, b) => (kn(a) - kn(b)) || byName(a, b));
    cards = cards.slice(0, 700);
    const SRC = { snapshot:"Built-in calendar of saints, with the saved FishEaters links" + (SAINTDATA.updated ? " (updated " + SAINTDATA.updated.slice(0, 10) + ")" : ""), live:"Built-in calendar of saints, with FishEaters links loaded live just now", cache:"Built-in calendar of saints, with the FishEaters links last read on this device" + (SAINTDATA.updated ? " (" + SAINTDATA.updated.slice(0, 10) + ")" : ""), calendar:"Built-in calendar of saints. Saints without a saved page open through New Advent; FishEaters links are added after the next data refresh." }[SAINTDATA.source] || "";
    const errs = SAINTDATA.errors.length ? '<details style="margin-top:6px"><summary>Technical details</summary><ul>' + SAINTDATA.errors.map((e) => "<li><b>" + esc(e.stage) + "</b> · " + esc(e.kind) + ": " + esc(e.msg) + "</li>").join("") + "</ul></details>" : "";
    const od = SA.sort === "today" ? '<p class="meta">Starting from today, ' + longDate(t) + ", then on through the year.</p>" : "";
    box.innerHTML = errs + (cards.length ? '<div class="grid g2">' + cards.map(saintCardHTML).join("") + "</div>" : '<div class="empty">Nothing matches “' + esc(q) + "”.</div>"); bind(cards);
    if($("saLive")) $("saLive").onclick = async () => { const b = $("saLive"); b.disabled = true; b.textContent = "Refreshing…"; try{ SAINTDATA.errors = []; await loadFESaints(true); fillSaintList(); }catch(e){ b.disabled = false; b.textContent = "Refresh FishEaters links"; const d = document.createElement("div"); d.className = "err"; d.innerHTML = "Live refresh failed — the list above is unchanged.<ul>" + SAINTDATA.errors.map((x) => "<li><b>" + esc(x.stage) + "</b> · " + esc(x.kind) + ": " + esc(x.msg) + "</li>").join("") + "</ul>"; box.prepend(d); } };
  } else if(SA.src === "ml"){
    if(isMuted("https://mycatholic.life")){ box.innerHTML = '<div class="note">My Catholic Life is muted in the Catholic Hub.</div>'; return; }
    box.innerHTML = '<div class="empty">Loading the saints…</div>'; SAINTDATA.errors = SAINTDATA.errors.filter((e) => !/my catholic life/.test(e.stage));
    let items; try{ items = await loadMlSaints(); }catch(e){ const tech = SAINTDATA.errors.filter((x) => /my catholic life/.test(x.stage)); box.innerHTML = '<div class="err">The My Catholic Life list couldn’t be loaded right now. <a href="' + ML_URL + '" target="_blank" rel="noopener">Open it on mycatholic.life ↗</a><details><summary>Technical details</summary><ul>' + tech.map((x) => "<li><b>" + esc(x.stage) + "</b> · " + esc(x.kind) + ": " + esc(x.msg) + "</li>").join("") + "</ul></details></div>"; return; }
    const base = (n) => fzNorm(n.replace(/^(saint|saints|st\.?|ss\.?|blessed|bl\.?)\s+/i, ""));
    cards = items.map((x) => ({ name:x.name, href:x.u, full:x.full, sub:patronOf(x.name) ? "Patron of " + patronOf(x.name) : "" })).filter((x) => !q || fz(q, x.name + " " + x.sub)).sort((a, b) => base(a.name).localeCompare(base(b.name)));
    box.innerHTML = '<p class="meta">' + cards.length + ' saints from <a href="' + ML_URL + '" target="_blank" rel="noopener">mycatholic.life</a>' + (MLS.source === "snapshot" ? " (saved list" + (MLS.updated ? ", updated " + esc(MLS.updated.slice(0, 10)) : "") + ")" : MLS.source === "cache" ? " (copy kept on this device)" : " (read live)") + '. Saints marked “Full reflection + audio” have a longer reflection and often a recording. <a href="#podcasts">Podcast ↗</a></p>' + (cards.length ? '<div class="grid g2">' + cards.slice(0, 600).map(saintCardHTML).join("") + "</div>" : '<div class="empty">Nothing matches “' + esc(q) + "”.</div>"); bind(cards.slice(0, 600));
  } else {
    if(isMuted("https://www.newadvent.org")){ box.innerHTML = '<div class="note">New Advent is muted in the Catholic Hub.</div>'; return; }
    if(!q){ box.innerHTML = '<div class="empty">Type a saint’s name to search the Catholic Encyclopedia on New Advent.</div>'; return; }
    box.innerHTML = '<div class="empty">Searching New Advent…</div>';
    try{ const hits = await searchNA(q); cards = hits.map((x) => ({ name:x.name, href:x.href })); box.innerHTML = cards.length ? '<div class="grid g2">' + cards.map(saintCardHTML).join("") + "</div>" : '<div class="empty">No Catholic Encyclopedia entry found for “' + esc(q) + "”.</div>"; bind(cards); }
    catch(e){ box.innerHTML = '<div class="err">New Advent couldn’t be read from here right now. <a href="https://www.newadvent.org/cathen/" target="_blank" rel="noopener">Open the index ↗</a></div>'; }
  }
}
inits.saints = (force, id, arg) => { if(!$("p-saints").innerHTML || force !== true) drawSaints(); if(id === "saint" && arg) setTimeout(() => openSaint(arg, "fe"), 0); };

/* ---------- Shopping ---------- */
const SHOP = { items:[], status:{}, loaded:false, loading:null, section:"All", q:"", store:"all", shown:48 };
const sectionOf = (p) => { const t = p.title + " " + (p.type || ""); const s = SECTIONS.find((x) => x[1].test(t)); return s ? s[0] : "More"; };
async function loadStoreProducts(st){
  const d = await getJSON(st.site + "/products.json?limit=60", { ms:12000 });
  return (d.products || []).map((p) => { const v = (p.variants || [])[0] || {}; return { title:p.title, price:v.price, img:(p.images && p.images[0] && p.images[0].src) || "", url:st.site + "/products/" + p.handle, store:st.id, type:p.product_type || "" }; });
}
function loadShop(){
  if(SHOP.loading) return SHOP.loading;
  SHOP.loading = (async () => {
    const snapd = await snap("shops"); const live = STORES.filter((s) => s.kind === "shopify" && !isMuted(s.site)); let all = [];
    if(snapd && snapd.items){ all = snapd.items.filter((p) => { const st = STORES.find((s) => s.id === p.store); return st && !isMuted(st.site); }); live.forEach((s) => { SHOP.status[s.id] = (snapd.status && snapd.status[s.id]) || "snapshot"; }); }
    const build = () => { const by = {}; all.forEach((p) => { p.section = p.section || sectionOf(p); (by[p.store] = by[p.store] || []).push(p); }); const o = []; let more = true, i = 0; while(more){ more = false; for(const k in by){ if(by[k][i]){ o.push(by[k][i]); more = true; } } i++; } SHOP.items = o; };
    SHOP.pending = live.filter((st) => !all.some((p) => p.store === st.id)).length; build(); SHOP.loaded = true; if(all.length) drawShop();
    await Promise.all(live.map(async (st) => { if(all.some((p) => p.store === st.id)) return; try{ const items = await loadStoreProducts(st); all = all.concat(items); SHOP.status[st.id] = items.length ? "ok" : "empty"; }catch(e){ SHOP.status[st.id] = "fail"; SHOP.why = SHOP.why || netWhy(); } SHOP.pending--; build(); drawShop(); }));
    build();
  })();
  return SHOP.loading;
}
const money = (v) => v != null && v !== "" && !isNaN(+v) ? "$" + (+v).toFixed(2) : "";
function drawShop(){
  const root = $("p-shopping"); if(!root.dataset.ok){ root.dataset.ok = 1; root.innerHTML = '<h1>Shopping</h1><p class="lead">Catholic shops in one place. Every store is listed below with a direct link.</p><div id="shTop"></div><div id="shGrid"></div><h2 style="margin-top:28px">All Catholic shops</h2><div id="shDir"></div>'; }
  const stores = STORES.filter((s) => !isMuted(s.site || s.name)); const sections = ["All"].concat(SECTIONS.map((s) => s[0]), "More");
  const active = SHOP.items.filter((p) => stores.some((s) => s.id === p.store));
  const list = active.filter((p) => (SHOP.section === "All" || p.section === SHOP.section) && (SHOP.store === "all" || p.store === SHOP.store) && (!SHOP.q || fz(SHOP.q, p.title + " " + p.type + " " + (p.section || "") + " " + ((STORES.find((s) => s.id === p.store) || {}).name || ""))));
  if(!$("shopQ")){
    $("shTop").innerHTML = '<div class="field"><input class="f" id="shopQ" type="search" autocomplete="off" placeholder="Search products…" value="' + esc(SHOP.q) + '" aria-label="Search products"><select class="f" id="shStore" style="max-width:240px" aria-label="Store"><option value="all">All stores</option>' + stores.filter((s) => s.kind === "shopify" || SHOP.items.some((p) => p.store === s.id)).map((s) => '<option value="' + s.id + '"' + (SHOP.store === s.id ? " selected" : "") + ">" + esc(s.name) + "</option>").join("") + '<optgroup label="Stores that don’t share a product list">' + stores.filter((s) => s.kind !== "shopify" && !SHOP.items.some((p) => p.store === s.id)).map((s) => '<option value="' + s.id + '"' + (SHOP.store === s.id ? " selected" : "") + ">" + esc(s.name) + "</option>").join("") + '</optgroup></select></div><div class="chips">' + sections.map((s) => '<button class="chip" data-sec="' + esc(s) + '" aria-pressed="' + (SHOP.section === s) + '">' + esc(s) + "</button>").join("") + "</div>";
    let tm = 0; $("shopQ").oninput = () => { clearTimeout(tm); tm = setTimeout(() => { SHOP.q = $("shopQ").value; SHOP.shown = 48; drawShop(); }, 150); };
    $("shopQ").onkeydown = (e) => { if(e.key === "Enter"){ clearTimeout(tm); SHOP.q = $("shopQ").value; SHOP.shown = 48; drawShop(); } };
      }
  $("shTop").querySelectorAll("[data-sec]").forEach((b) => b.setAttribute("aria-pressed", SHOP.section === b.dataset.sec));
  if(document.activeElement !== $("shopQ")) $("shopQ").value = SHOP.q; $("shStore").value = SHOP.store;
  const picked = STORES.find((x) => x.id === SHOP.store && x.kind !== "shopify" && !SHOP.items.some((p) => p.store === x.id));
  if(picked){ const dm = hostOf(picked.site); $("shGrid").innerHTML = '<div class="card"><h3>' + esc(picked.name) + '</h3><p class="meta">' + esc(picked.name) + ' doesn’t let other websites read its product list, so its products can’t be shown here. You can still open the store, or search it.</p><div class="row"><a class="primary" href="' + esc(picked.site) + '" target="_blank" rel="noopener">' + ic("external") + ' Visit store</a><button class="ghost" id="shSite">' + ic("search") + ' Search ' + esc(picked.name) + (SHOP.q ? " for “" + esc(SHOP.q) + "”" : "") + '</button></div></div>'; $("shSite").onclick = () => siteSearchWeb(dm, SHOP.q || "Catholic"); }
  else
  $("shGrid").innerHTML = (!SHOP.loaded || (SHOP.pending > 0 && !list.length)) ? '<div class="empty">Loading products from the stores…</div>' : list.length ? '<div class="grid g3">' + list.slice(0, SHOP.shown).map((p, i) => '<div class="prodw"><a class="prod" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + (p.img ? '<img loading="lazy" referrerpolicy="no-referrer" alt="" src="' + esc(p.img) + '">' : '<div style="aspect-ratio:1"></div>') + "<div><b>" + esc(p.title) + "</b><span>" + esc(money(p.price)) + (p.price ? " · " : "") + esc((STORES.find((s) => s.id === p.store) || {}).name || "") + '</span></div></a><button class="shbtn" data-sh="' + i + '" aria-label="Share ' + esc(p.title) + '" title="Share">' + ic("share") + "</button></div>").join("") + "</div>" + (list.length > SHOP.shown ? '<p><button class="ghost" id="shMore">Show more</button></p>' : "") : '<div class="note">No products to show' + (SHOP.q || SHOP.section !== "All" || SHOP.store !== "all" ? " for this filter." : " — stores often block other websites from reading their catalog, and no saved copy has been created yet (the scheduled update does this; see the README).") + ' Use the store links below, which always work.' + (SHOP.why ? '<br><small>' + esc(SHOP.why) + '</small>' : "") + '</div>';
  $("shDir").innerHTML = '<div class="grid g2">' + stores.map((s) => { const st = SHOP.status[s.id]; const badge = st === "ok" || st === "snapshot" ? '<span class="chip" style="cursor:default">' + ic("check") + " products listed</span>" : st === "fail" ? '<span class="chip" style="cursor:default">' + ic("warn") + " visit the store</span>" : ""; return '<div class="card"><div class="kicker">' + esc(s.cat) + "</div><h3>" + esc(s.name) + '</h3><p class="meta">' + esc(s.blurb) + '</p><div class="row">' + (s.site ? '<a class="primary" href="' + esc(s.site) + '" target="_blank" rel="noopener">' + ic("external") + " Visit store</a>" + (s.kind !== "shopify" && !SHOP.items.some((p) => p.store === s.id) ? '<button class="ghost" data-ssite="' + esc(hostOf(s.site)) + '">' + ic("search") + " Search products</button>" : "") : '<button class="primary" data-find="' + esc(s.q) + '">' + ic("search") + " Find it</button>") + badge + "</div></div>"; }).join("") + "</div>";
  $("shStore").onchange = () => { SHOP.store = $("shStore").value; SHOP.shown = 48; drawShop(); };
  $("shTop").querySelectorAll("[data-sec]").forEach((b) => b.onclick = () => { SHOP.section = b.dataset.sec; SHOP.shown = 48; drawShop(); });
  $("shGrid").querySelectorAll("[data-sh]").forEach((b) => b.onclick = (e) => { e.preventDefault(); const p = list[+b.dataset.sh]; if(!p) return; shareProduct(p); });
  if($("shMore")) $("shMore").onclick = () => { SHOP.shown += 48; drawShop(); };
  $("shDir").querySelectorAll("[data-ssite]").forEach((b) => b.onclick = () => { const q = ($("shopQ").value || "").trim(); if(!q){ $("shopQ").focus(); toast("Type what to look for in the search box at the top first"); return; } siteSearchWeb(b.dataset.ssite, q); });
  $("shDir").querySelectorAll("[data-find]").forEach((b) => b.onclick = () => webSearch(b.dataset.find));
}
const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const SHORT_U = (s) => String(s || "").replace(/^https:\/\/(www\.)?/, (m, w) => w ? "~" : "");
const cleanArtUrl = (u) => { try{ const x = new URL(u); [...x.searchParams.keys()].forEach((k) => { if(/^(utm_|fbclid|gclid|mc_|ref|source|igshid)/i.test(k)) x.searchParams.delete(k); }); x.hash = ""; return x.href.replace(/\/$/, ""); }catch(e){ return u; } };
const artLinkArg = (u) => { const old = "a=" + pkd({ u:u }, ["u"], ["u"]); let z = null; try{ z = zpack.pack(u); }catch(e){} return z && ("z=" + z).length < old.length ? "z=" + z : old; };
const slugTitle = (u) => { try{ const s = decodeURIComponent(new URL(u).pathname.split("/").filter(Boolean).pop() || "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " ").trim(); return s ? s.replace(/\b\w/g, (c) => c.toUpperCase()) : "Shared article"; }catch(e){ return "Shared article"; } };
const pkd = (o, keys, uk) => b64e(keys.map((k) => { const v = o[k]; return v == null || v === "" ? "" : uk.indexOf(k) >= 0 ? SHORT_U(v) : v; }));
const upk = (s, keys, uk) => { const d = b64d(s); if(!d) return null; if(!Array.isArray(d)) return d; const o = {}; keys.forEach((k, i) => { let v = d[i] == null ? "" : d[i]; if(v && uk.indexOf(k) >= 0) v = v[0] === "~" ? "https://www." + v.slice(1) : /^https?:/.test(v) ? v : "https://" + v; o[k] = v; }); return o; };
const b64d = (t) => { try{ return JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, "+").replace(/_/g, "/"))))); }catch(e){ return null; } };
const okUrl = (u) => /^https?:\/\//i.test(u || "") ? u : "";
function shareProduct(p){
  const st = (STORES.find((x) => x.id === p.store) || {}).name || "";
  share(p.title, p.title + (p.price ? " — " + money(p.price) : "") + (st ? " at " + st : ""), "shopping:p=" + pkd({ t:p.title, p:p.price || "", u:p.url, s:p.store, i:(p.img || "").length < 90 ? p.img : "" }, ["t","p","u","s","i"], ["u","i"]));
}
function showSharedProduct(arg){
  let box = $("shShared"); if(!box){ box = document.createElement("div"); box.id = "shShared"; const lead = $("p-shopping").querySelector(".lead"); if(lead) lead.after(box); else $("p-shopping").prepend(box); }
  const o = /^p=/.test(arg || "") ? upk(arg.slice(2), ["t","p","u","s","i"], ["u","i"]) : null; if(!o || !okUrl(o.u)){ box.innerHTML = ""; return; }
  const st = (STORES.find((x) => x.id === o.s) || {}).name || "";
  box.innerHTML = '<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:16px;border-color:var(--gold)"><div class="kicker" style="width:100%">' + ic("share") + "Shared with you</div>" + (okUrl(o.i) ? '<img alt="" referrerpolicy="no-referrer" src="' + esc(o.i) + '" style="width:120px;height:120px;object-fit:cover;border-radius:12px">' : "") + '<div style="flex:1;min-width:200px"><h3>' + esc(o.t || "") + '</h3><div class="meta">' + esc(money(o.p)) + (o.p && st ? " · " : "") + esc(st) + '</div><div class="row" style="margin-top:10px"><a class="primary" target="_blank" rel="noopener" href="' + esc(o.u) + '">' + ic("external") + " View on the store</a><button class=\"ghost\" id=\"shClose\">Close</button></div></div></div>";
  $("shClose").onclick = () => { box.innerHTML = ""; history.replaceState(null, "", "#shopping"); };
}
inits.shopping = (force, id, arg) => { drawShop(); showSharedProduct(arg); loadShop().then(drawShop); };

/* ---------- Articles ---------- */
const ART = { items:[], loaded:false, loading:null, open:null, errors:[] };
const okImg = (u) => /^(https?:\/\/\S+|(?!\w+:)[\w ./%-]+\.(png|jpe?g|webp|gif|svg))$/i.test(String(u || "").trim());
const hiRes = (u) => { try{ return u.replace(/-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp|gif))(\?.*)?$/i, "$1").replace(/([?&])(w|width|h|height|resize|fit|quality|q)=[^&]*/gi, "$1").replace(/[?&]+$/, "").replace(/\?&/, "?"); }catch(e){ return u; } };
function feedImg(it, full, desc){
  let u = ""; const cands = [...it.getElementsByTagName("*")].filter((e) => /^(media:)?(thumbnail|content)$/i.test(e.tagName) && e.getAttribute("url") && (/thumbnail/i.test(e.tagName) || /image/i.test(e.getAttribute("type") || e.getAttribute("medium") || "image")));
  cands.sort((a, b) => (+b.getAttribute("width") || 0) - (+a.getAttribute("width") || 0)); if(cands[0]) u = cands[0].getAttribute("url"); if(!u){ const en = [...it.getElementsByTagName("enclosure")].find((e) => /image/i.test(e.getAttribute("type") || "")); if(en) u = en.getAttribute("url"); }
  if(!u){ const t = (full || "") + (desc || ""); const xs = [...t.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((x) => x[1].replace(/&amp;/g, "&")).filter((s) => !/(pixel|spacer|1x1|avatar|emoji|gravatar)/i.test(s)); if(xs[0]) u = xs[0]; }
  u = u ? hiRes(u) : u; return okImg(u) && /^https?:/i.test(u) ? u : "";
}
function parseFeed(xml, f){
  const doc = new DOMParser().parseFromString(xml, "text/xml"); if(doc.querySelector("parsererror")) throw new Error("bad feed");
  return [...doc.querySelectorAll("item, entry")].slice(0, 12).map((it) => {
    const g = (t) => { const e = it.getElementsByTagName(t)[0]; return e ? e.textContent.trim() : ""; };
    let link = g("link"); const le = it.getElementsByTagName("link")[0]; if(le && le.getAttribute("href")) link = le.getAttribute("href");
    const full = g("content:encoded") || g("encoded") || g("content"); const desc = g("description") || g("summary") || "";
    return { id:f.id + ":" + link, title:cleanText(g("title")), link, date:new Date(g("pubDate") || g("published") || g("updated") || 0).getTime() || 0, source:f.name, host:hostOf(f.site), excerpt:cleanText(desc).slice(0, 260), cats:[...it.getElementsByTagName("category")].map((c) => c.textContent.trim()).join(" ").slice(0, 200), content:full.length > 400 ? full : "", mine:false, img:feedImg(it, full, desc) };
  }).filter((a) => a.title && a.link);
}
function md(src){
  const lines = src.replace(/\r/g, "").split("\n"); let h = "", list = null, para = [];
  const inl = (t) => esc(t).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const flushP = () => { if(para.length){ h += "<p>" + inl(para.join(" ")) + "</p>"; para = []; } }, flushL = () => { if(list){ h += "</" + list + ">"; list = null; } };
  lines.forEach((l) => { let m;
    if(!l.trim()){ flushP(); flushL(); }
    else if((m = l.match(/^(#{1,4})\s+(.*)/))){ flushP(); flushL(); const n = Math.min(4, m[1].length + 1); h += "<h" + n + ">" + inl(m[2]) + "</h" + n + ">"; }
    else if((m = l.match(/^>\s?(.*)/))){ flushP(); flushL(); h += "<blockquote>" + inl(m[1]) + "</blockquote>"; }
    else if((m = l.match(/^\s*[-*]\s+(.*)/))){ flushP(); if(list !== "ul"){ flushL(); h += "<ul>"; list = "ul"; } h += "<li>" + inl(m[1]) + "</li>"; }
    else if((m = l.match(/^\s*\d+\.\s+(.*)/))){ flushP(); if(list !== "ol"){ flushL(); h += "<ol>"; list = "ol"; } h += "<li>" + inl(m[1]) + "</li>"; }
    else if((m = l.match(/^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/)) && okImg(m[2])){ flushP(); flushL(); h += '<figure class="mdfig"><img loading="lazy" referrerpolicy="no-referrer" src="' + esc(m[2]) + '" alt="' + esc(m[1]) + '">' + (m[1] ? "<figcaption>" + esc(m[1]) + "</figcaption>" : "") + "</figure>"; }
    else para.push(l.trim()); });
  flushP(); flushL(); return h;
}
function parseOurs(file, raw){
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/); const meta = {}; let body = raw;
  if(m){ body = m[2]; m[1].split("\n").forEach((l) => { const i = l.indexOf(":"); if(i > 0) meta[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim().replace(/^["']|["']$/g, ""); }); }
  return { id:"mine:" + file, title:meta.title || file.replace(/\.md$/, ""), link:"", date:dayTime(meta.date), source:meta.author || "Our Articles", host:"", excerpt:meta.summary || cleanText(md(body)).slice(0, 220), content:md(body), mine:true, author:meta.author || "", tags:meta.tags || "", icon:meta.icon || "", img:okImg(meta.cover) ? meta.cover.trim() : "" };
}
async function loadMine(){
  try{ const idx = await getJSON("articles/index.json", { direct:true, ms:6000 }); const files = (idx.articles || []).filter((f) => !/^TEMPLATE/i.test(f));
    const got = await Promise.all(files.map((f) => getText("articles/" + f, { direct:true, ms:8000 }).then((t) => parseOurs(f, t)).catch(() => null))); return got.filter(Boolean);
  }catch(e){ return []; }
}

/* ---------- FishEaters articles (everything that isn't a saint, prayer list or library file) ---------- */
function loadFEArticles(){
  return memo("fearticles", async () => {
    const html = await getText(FE, { ms:20000 }); const doc = new DOMParser().parseFromString(html, "text/html"); const seen = new Set(), out = [];
    const skip = /(^|\/)(index|sanctoral|customs|catholiclibrary|prayers|sheen)\.html?$|\.(pdf|mp3|jpg|png|gif)$|^#|mailto:/i;
    doc.querySelectorAll("a[href]").forEach((a) => {
      let u; try{ u = new URL(a.getAttribute("href"), FE); }catch(e){ return; } if(!/(^|\.)fisheaters\.com$/i.test(u.hostname) || !/\.html?$/i.test(u.pathname) || skip.test(u.pathname + u.hash)) return;
      const t = a.textContent.replace(/\s+/g, " ").trim(); if(t.length < 4 || t.length > 90 || /^(St\.?|Saint|Blessed|Bl\.)\s/i.test(t) || /^(home|index|search|contact|donate|about|next|back|top)\b/i.test(t)) return;
      u.hash = ""; const link = u.href; if(seen.has(link)) return; seen.add(link);
      out.push({ id:"fe:" + link, title:t, link, date:0, source:"FishEaters", host:"fisheaters.com", excerpt:"A FishEaters page on the Catholic faith and traditional Catholic life.", content:"", mine:false });
    });
    if(out.length < 5) throw new Error("no items"); return out.slice(0, 250);
  });
}
function loadAllArticles(force){
  if(force){ ART.loading = null; ART.loaded = false; }
  if(ART.loading) return ART.loading;
  ART.loading = (async () => {
    const mine = await loadMine(); let items = mine.slice(); ART.errors = [];
    const sn = await snap("feeds"); const feeds = FEEDS.filter((f) => !isMuted(f.site));
    const have = new Set(); if(sn && sn.items && sn.items.length){ items = items.concat(sn.items.filter((a) => !isMuted(a.link || "https://" + a.host))); sn.items.forEach((a) => have.add(a.source)); ART.snapUpdated = sn.updated; }
    if(!isMuted(FE)) try{ items = items.concat(await loadFEArticles()); }catch(e){ ART.errors.push("FishEaters"); }
    await Promise.all(feeds.filter((f) => !have.has(f.name)).map(async (f) => { try{ items = items.concat(parseFeed(await getText(f.url, { ms:10000 }), f)); }catch(e){ ART.errors.push(f.name); } }));
    const seen = new Set(); items = items.filter((a) => !isMuted(a.link || "https://" + a.host) && !seen.has(a.id) && seen.add(a.id)).sort((a, b) => (b.mine - a.mine) * 0 + b.date - a.date);
    ART.items = items; ART.loaded = true; return items;
  })();
  return ART.loading;
}
const fmtDate = (t) => t ? new Date(t).toLocaleDateString(undefined, { year:"numeric", month:"short", day:"numeric" }) : "";
const iconImg = (u) => '<img class="srcimg" src="' + esc(u) + '" alt="" width="20" height="20" loading="lazy" referrerpolicy="no-referrer">';
function customIcon(a){ return a.icon || ""; }
const srcIcon = (a) => { const c = customIcon(a); if(c) return iconImg(c); return a.mine || !a.host || S.favicons === false ? ic(a.mine ? "edit" : "article") : favHTML({ dom:a.host, c:"Articles" }); };
const dayTime = (s) => { const m = /^\s*(\d{4})-(\d{2})-(\d{2})\s*$/.exec(String(s || "")); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12).getTime() : (new Date(s || 0).getTime() || 0); };
const artShort = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); if(t.length <= n) return t; const c = t.slice(0, n).replace(/\s+\S*$/, ""); return (c || t.slice(0, n)) + "…"; };
const articleRow = (a, i) => '<button class="item" data-a="' + esc(a.id) + '">' + srcIcon(a) + (a.img ? '<img class="arthumb" loading="lazy" referrerpolicy="no-referrer" alt="" src="' + esc(a.img) + '" onerror="this.remove()">' : "") + "<span><small>" + esc(a.source) + (a.mine ? " · Our Articles" : "") + (edPickArticle(a) ? EDCHIP : "") + (a.date ? " · " + fmtDate(a.date) : "") + "</small><b>" + esc(a.title) + "</b><small>" + esc(a.mine ? a.excerpt.slice(0, 150) : artShort(a.excerpt, 80)) + '</small></span><span class="go">Read ' + ic("next") + "</span></button>";
const bindArticleRows = (root, items) => { bindFavs(root); root.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => openArticle(items.find((a) => a.id === b.dataset.a))); };
function openArticle(a){ if(!a) return; ART.open = a; if(location.hash === "#articles") inits.articles(true); else go("articles"); }
async function drawArticleView(a, box){
  box.innerHTML = '<p><button class="ghost" id="avBack">' + ic("prev") + ' All articles</button></p><div class="reader"><div class="kicker">' + ic("article") + esc(a.source) + (a.date ? " · " + fmtDate(a.date) : "") + "</div><h2>" + esc(a.title) + "</h2>" + (a.img ? '<img class="arcover" referrerpolicy="no-referrer" alt="" src="' + esc(a.img) + '" onerror="this.remove()">' : "") + '<div id="avBody"><div class="empty">Loading the article…</div></div></div>';
  $("avBack").onclick = () => { ART.open = null; inits.articles(true); };
  $("avBody").insertAdjacentHTML("beforebegin", '<p class="meta">' + (a.mine ? "Written for this site" + (a.author ? " by " + esc(a.author) : "") + "." : 'Article from <b>' + esc(a.source) + "</b>, shown here for reading; all rights remain with the author and publisher.") + '</p><div class="row">' + (a.link ? '<a class="primary" href="' + esc(a.link) + '" target="_blank" rel="noopener">' + ic("external") + " Read on " + esc(a.source) + "</a>" : "") + '<button class="ghost" id="avShare">' + ic("share") + " Share</button>" + (a.host ? '<button class="ghost" id="avMute">' + ic("eyeoff") + " Hide articles from " + esc(a.source) + "</button>" : "") + "</div>");
  let body = a.content ? (a.mine ? a.content : clean(a.content, a.link)) : "";
  if(!body && a.link){ try{ const html = await getText(a.link, { ms:20000 }); body = clean(mainOf(html, ["article .entry-content", ".entry-content", ".post-content", ".article-content", "article", "main"]), a.link); }catch(e){} }
  const plain = body.replace(/<[^>]+>/g, "").trim();
  $("avBody").innerHTML = plain.length > 200 ? body : (a.excerpt ? '<p>' + esc(a.excerpt) + ' …</p>' : "") + '<div class="note">' + ic("info") + ' This site doesn’t allow its full article to be read here (it blocks outside readers, or didn’t answer). Use “Open on the original site” below.</div>';
  $("avShare").onclick = () => share(a.title, a.title + " — " + a.source, "articles:" + (a.mine ? "m=" + encodeURIComponent(a.id) : artLinkArg(cleanArtUrl(a.link))));
  if($("avMute")) $("avMute").onclick = () => { MUTED.add(a.host); saveMuted(); ART.open = null; loadAllArticles(true).then(() => inits.articles(true)); toast("Hidden: " + a.source); };
  window.scrollTo(0, 0);
}
inits.articles = async (force, id, arg) => {
  const root = $("p-articles");
  if(arg && (arg.indexOf("a=") === 0 || arg.indexOf("z=") === 0)){ const o = arg[0] === "z" ? { u:zpack.unpack(arg.slice(2)) || "" } : (upk(arg.slice(2), ["u"], ["u"]) || {}); if(o.u && /^https?:\/\//.test(o.u)){ const known = (ART.items || []).find((x) => x.link && cleanArtUrl(x.link) === o.u); if(known) o.t = known.title; ART.open = { id:"s:" + o.u, title:o.t || slugTitle(o.u), link:o.u, source:o.s || hostOf(o.u), host:o.h || hostOf(o.u), date:0, excerpt:"", content:"", mine:false }; } }
  else if(arg && arg.indexOf("m=") === 0){ const mid = decodeURIComponent(arg.slice(2)); const all = await loadAllArticles(); const f = all.find((x) => x.id === mid); if(f) ART.open = f; }
  if(ART.open){ root.innerHTML = '<div id="avBox"></div>'; drawArticleView(ART.open, $("avBox")); return; }
  root.innerHTML = '<h1>Articles</h1><p class="lead">Fresh writing from Catholic blogs and magazines, together with our own articles — all readable here. Hide any source from the Catholic Hub or from an article.</p><div class="field"><input class="f" id="arQ" placeholder="Filter articles…" aria-label="Filter articles"><select class="f" id="arSrc" style="max-width:220px" aria-label="Source"><option value="">All sources</option></select><select class="f" id="arSort" style="max-width:170px" aria-label="Sort"><option value="new">Newest first</option><option value="src">By source</option></select><button class="ghost" id="arRe">' + ic("refresh") + ' Refresh</button></div><div class="chips" id="arTopics" role="group" aria-label="Topic"></div><div id="arList"><div class="empty">Loading articles…</div></div>';
  const TOPICS = [["Politics", /politic|election|congress|senate|president|trump|biden|vote|voter|government|supreme court|legislat|bill\b|law\b|policy|immigra|democrat|republican|campaign|abortion law|religious liberty|court/i], ["Faith & morals", /moral|sin\b|virtue|grace|conscience|doctrine|teaching|catechism|faith|ethic|chastity|marriage|sacrament|confession|prayer|holiness|vice/i], ["Life & family", /abortion|pro-life|life\b|family|families|parent|children|marriage|pregnan|euthanasia|contracept|motherhood|fatherhood|homeschool/i], ["Church news", /pope|vatican|bishop|cardinal|diocese|synod|archbishop|council|priest|clergy|leo xiv|francis/i], ["Liturgy & Mass", /mass\b|liturg|latin|rite|missal|chant|altar|communion|eucharist|vestment|tridentine|tlm|advent|lent|easter|christmas/i], ["Culture & society", /culture|society|media|film|movie|book|education|school|technology|\bai\b|art\b|music|history|war\b|economy/i], ["Saints & history", /saint|st\.|blessed|martyr|history|medieval|father of the church|doctor of the church/i], ["Apologetics", /apolog|protestant|atheis|evidence|argument|defend|debate|objection|reason|philosoph/i]];
  ART.topic = ART.topic || "";
  const tbox = $("arTopics"); tbox.innerHTML = [["", "All topics"]].concat(TOPICS.map((t) => [t[0], t[0]])).map((t) => '<button class="chip" data-t="' + esc(t[0]) + '" aria-pressed="' + (ART.topic === t[0]) + '">' + esc(t[1]) + "</button>").join("");
  tbox.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { ART.topic = b.dataset.t; tbox.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(ART.items); });
  const topicOk = (a) => { if(!ART.topic) return true; const t = TOPICS.find((x) => x[0] === ART.topic); return t && t[1].test(a.title + " " + (a.cats || "") + " " + (a.tags || "") + " " + a.excerpt); };
  const draw = (items) => { const q = $("arQ").value.toLowerCase(); const srcSel = $("arSrc"); const cur = srcSel.value; const srcs = [...new Set(items.map((a) => a.mine ? "★ Our Articles" : a.source))].sort(); if(srcSel.options.length !== srcs.length + 1){ srcSel.innerHTML = '<option value="">All sources</option>' + srcs.map((x) => "<option>" + esc(x) + "</option>").join(""); srcSel.value = cur; }
    let l = items.filter((a) => topicOk(a) && (!q || fz(q, a.title + " " + a.source + " " + a.excerpt)) && (!srcSel.value || (a.mine ? "★ Our Articles" : a.source) === srcSel.value)); if($("arSort").value === "src") l = l.slice().sort((x, y) => x.source.localeCompare(y.source) || y.date - x.date); $("arList").innerHTML = (ART.errors.length ? '<div class="note" style="margin-bottom:10px">Couldn’t reach: ' + esc(ART.errors.join(", ")) + ". Other sources are shown.</div>" : "") + (l.length ? '<div class="list">' + l.map(articleRow).join("") + "</div>" : '<div class="empty">No articles to show.</div>'); bindArticleRows($("arList"), l); };
  loadAllArticles().then(draw); $("arQ").oninput = () => draw(ART.items); $("arSrc").onchange = $("arSort").onchange = () => draw(ART.items); $("arRe").onclick = () => { $("arList").innerHTML = '<div class="empty">Refreshing…</div>'; loadAllArticles(true).then(draw); };
};
inits.mine = async () => {
  const root = $("p-mine"); root.innerHTML = '<h1>Our Articles</h1><p class="lead">Articles written for this site — by the owner and by friends. They also appear in the main Articles list.</p><div id="miList"><div class="empty">Loading…</div></div>';
  const items = (await loadAllArticles()).filter((a) => a.mine);
  $("miList").innerHTML = items.length ? '<div class="list">' + items.map(articleRow).join("") + "</div>" : '<div class="card"><h3>No articles yet</h3><p>Check back soon.</p></div>';
  bindArticleRows($("miList"), items);
};

/* ---------- Catholic Hub ---------- */
const HUB_ITEMS = /*HUB*/[]/*ENDHUB*/;
const HUBS = { cat:"All", q:"", sq:"" };
function hubItems(){
  const custom = jparse(load("sa_hub_custom"), []);
  return HUB_ITEMS.map((x) => ({ n:x[0], u:x[1], c:x[2], d:x[3], use:x[4], dom:x[1] ? hostOf(x[1]) : "", find:x[5] || x[0] })).concat(custom.map((x) => ({ n:x.n, u:x.u, c:"My sites", d:"Added by you", use:"search", dom:hostOf(x.u), find:x.n, mine:true })));
}
function favHTML(x){
  const ph = ic(x.c === "Shopping" ? "box" : "network");
  if(S.favicons === false || !x.dom) return ph;
  return '<span class="fav">' + ph + '<img class="favimg" alt="" width="20" height="20" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="https://icons.duckduckgo.com/ip3/' + encodeURIComponent(x.dom) + '.ico"></span>';
}
function bindFavs(root){ root.querySelectorAll("img.favimg").forEach((im) => { im.onload = () => { if(im.naturalWidth > 1){ im.classList.add("ok"); im.parentNode.classList.add("has"); } }; im.onerror = () => im.remove(); if(im.complete && im.naturalWidth > 1){ im.classList.add("ok"); im.parentNode.classList.add("has"); } }); }
const isPinned = (x) => (S.pins || []).includes(x.u || x.n);
const hubPick = (x) => S.editors && edOn("hub") && edList("hub").some((e) => { e = String(e.url || e.title || e).toLowerCase(); return e === (x.n || "").toLowerCase() || (x.u && hostOf(x.u) === hostOf(e.startsWith("http") ? e : "https://" + e)); }) ? 1 : 0;
function drawHub(){
  const root = $("p-hub"); const all = hubItems(); const cats = ["All"].concat([...new Set(all.map((x) => x.c))]); const q = HUBS.q.toLowerCase();
  const list = all.filter((x) => (HUBS.cat === "All" || x.c === HUBS.cat) && (!q || fz(q, x.n + " " + x.d + " " + x.c))).map((x, i) => ({ x, i })).sort((a, b) => (isPinned(b.x) - isPinned(a.x)) || (hubPick(b.x) - hubPick(a.x)) || (a.i - b.i)).map((o) => o.x);
  root.innerHTML = '<h1>Catholic Hub</h1><p class="lead">Every Catholic website we can pull from — and a search for all of them. Use the eye to <b>hide a source</b>: its articles, shops and saints stop appearing across the site.</p>' +
    '<div class="field"><input class="f" id="hubq" placeholder="Filter this list" value="' + esc(HUBS.q) + '" aria-label="Filter sites"></div><div class="field"><input class="f" id="hubsq" placeholder="Search inside a site: type here, then press “Search here” on a site" value="' + esc(HUBS.sq) + '"></div>' +
    '<div class="chips">' + cats.map((c) => '<button class="chip" data-c="' + esc(c) + '" aria-pressed="' + (HUBS.cat === c) + '">' + esc(c) + "</button>").join("") + '</div><div class="list">' +
    list.map((x, i) => { const m = x.u && isMuted(x.u); return '<details class="card hubd" data-h="' + esc(x.dom) + '" style="margin-top:8px;' + (m ? "opacity:.55" : "") + '"><summary class="hubs">' + favHTML(x) + "<span><b>" + esc(x.n) + "</b>" + (hubPick(x) ? ' <span class="chip" style="cursor:default">★ Editor’s choice</span>' : "") + "<small>" + esc(x.d) + "</small><small>" + esc(x.c) + (x.dom ? " · " + esc(x.dom) : "") + '</small></span></summary><div class="hubb"><div class="row" style="flex-wrap:wrap;margin:10px 0"><button class="ghost pinb" data-pin="' + esc(x.u || x.n) + '" aria-pressed="' + isPinned(x) + '" title="Pin to top">' + (isPinned(x) ? "★ Pinned" : "☆ Pin") + "</button>" + (x.u ? '<a class="ghost" href="' + esc(x.u) + '" target="_blank" rel="noopener">Open ' + ic("external") + "</a>" : '<button class="ghost" data-find="' + i + '">Find it</button>') + (x.dom ? '<button class="ghost" data-here="' + i + '">Search here</button>' : "") + (x.u ? '<button class="ghost" data-mute="' + i + '" aria-pressed="' + !!m + '" title="' + (m ? "Show this source again" : "Hide this source everywhere") + '">' + ic(m ? "eyeoff" : "eye") + "</button>" : "") + (x.mine ? '<button class="ghost" data-del="' + i + '" aria-label="Remove">' + ic("close") + "</button>" : "") + '</div><div class="hubmap meta">' + (x.dom ? "Opening this list…" : "") + "</div></div></details>"; }).join("") + "</div>" +
    '<div class="card" style="margin-top:18px"><h3>Add a site</h3><div class="field"><input class="f" id="hubN" placeholder="Name"><input class="f" id="hubU" placeholder="https://example.com"><button class="primary" id="hubAdd">' + ic("add") + " Add</button></div></div>";
  bindFavs(root);
  root.querySelectorAll("details.hubd").forEach((d) => d.addEventListener("toggle", async () => { if(!d.open || d.dataset.done) return; d.dataset.done = "1"; const box = d.querySelector(".hubmap"), dom = d.dataset.h; if(!dom){ box.textContent = ""; return; }
    const sn = await snap("hub-sitemaps"), e = sn && sn.sites && (sn.sites[dom] || sn.sites[dom.replace(/^www\./, "")]);
    const u = list.find((y) => y.dom === dom); const origin = u && u.u ? new URL(u.u).origin : "https://" + dom;
    if(!e || !e.p || !e.p.length){ box.innerHTML = sn ? "We couldn’t read a sitemap for this site, so there is no page list. Use “Open” or “Search here” above." : "The page lists load once the site’s “Update data” action has run (see the setup notes)."; return; }
    const nice = (p) => { let segs = p.split("?")[0].split("/").filter(Boolean).map((z) => z.replace(/\.[a-z0-9]{2,5}$/i, "")).filter((z) => !/^(index|default|home|main|en|eng|english|us)(_en)?$/i.test(z) && !/^index_/i.test(z)); let t = segs.pop() || p; try{ t = decodeURIComponent(t); }catch(_){} t = t.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_+]+/g, " ").trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : p; };
    box.innerHTML = '<div class="list">' + e.p.map((pp) => '<a class="item" target="_blank" rel="noopener" href="' + esc(origin + pp) + '"><span><b>' + esc(nice(pp)) + "</b><small>" + esc(pp) + '</small></span><span class="go">' + ic("external") + "</span></a>").join("") + '</div><p class="meta">Showing ' + e.p.length + (e.total > e.p.length ? " of " + e.total : "") + ' pages from the site’s own sitemap' + (e.updated ? ", saved " + esc(String(e.updated).slice(0, 10)) : "") + ".</p>";
  }));
  $("hubq").oninput = () => { HUBS.q = $("hubq").value; drawHub(); const e = $("hubq"); e.focus(); e.setSelectionRange(e.value.length, e.value.length); };
  $("hubsq").oninput = () => { HUBS.sq = $("hubsq").value; };
  root.querySelectorAll("[data-c]").forEach((b) => b.onclick = () => { HUBS.cat = b.dataset.c; drawHub(); });
  root.querySelectorAll("[data-pin]").forEach((b) => b.onclick = () => { const k = b.dataset.pin; S.pins = S.pins || []; const i = S.pins.indexOf(k); if(i >= 0) S.pins.splice(i, 1); else S.pins.push(k); saveS(); drawHub(); });
  root.querySelectorAll("[data-find]").forEach((b) => b.onclick = () => webSearch(list[+b.dataset.find].find));
  root.querySelectorAll("[data-here]").forEach((b) => b.onclick = () => { const q2 = $("hubsq").value.trim(); if(!q2){ $("hubsq").focus(); toast("Type what to search for first"); return; } siteSearchWeb(list[+b.dataset.here].dom, q2); });
  root.querySelectorAll("[data-mute]").forEach((b) => b.onclick = () => { const h = hostOf(list[+b.dataset.mute].u); if(MUTED.has(h)) MUTED.delete(h); else MUTED.add(h); saveMuted(); ART.loading = null; SHOP.loading = null; SHOP.loaded = false; SHOP.items = []; loadAllArticles(true); drawHub(); });
  root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { const c = jparse(load("sa_hub_custom"), []); const x = list[+b.dataset.del]; store("sa_hub_custom", JSON.stringify(c.filter((y) => y.u !== x.u))); drawHub(); });
  $("hubAdd").onclick = () => { let n = $("hubN").value.trim(), u = $("hubU").value.trim(); if(!n || !u) return; if(!/^https?:\/\//.test(u)) u = "https://" + u; const c = jparse(load("sa_hub_custom"), []); c.push({ n, u }); store("sa_hub_custom", JSON.stringify(c)); drawHub(); };
}
inits.hub = (force) => { if(force !== true || !$("p-hub").innerHTML) drawHub(); };

/* ---------- Settings ---------- */
function sw(id, label, sub, on){ return '<div class="sw"><div class="sub"><b>' + label + "</b><small>" + sub + '</small></div><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + ' style="width:22px;height:22px"></div>'; }
function drawSettings(){
  const root = $("p-settings"); const muted = [...MUTED];
  root.innerHTML = '<h1>Settings</h1><p class="lead">Saved on this device only.</p><div class="card"><div class="sw"><div class="sub"><b>Search engine</b><small>Used by the Home search and every “search the web” button</small></div><select class="f" id="stEng" style="max-width:220px">' + Object.keys(ENGINES).map((k) => '<option value="' + k + '"' + (S.engine === k ? " selected" : "") + ">" + ENGINES[k].name + "</option>").join("") + "</select></div>" +
    '<div class="field" id="stCustomRow"' + (S.engine === "custom" ? "" : " hidden") + '><input class="f" id="stCustom" placeholder="https://search.example.com/?q=%s" value="' + esc(S.custom) + '"></div>' +
    '<div class="sw"><div class="sub"><b>Appearance</b><small>Light, dark or follow your device</small></div><select class="f" id="stTheme" style="max-width:220px"><option value="auto">Automatic</option><option value="light">Light</option><option value="dark">Dark</option></select></div>' +
    '<div class="sw"><div class="sub"><b>Page width</b><small>Full width stretches the page to both edges of the screen (best on wide monitors)</small></div><select class="f" id="stWide" style="max-width:220px"><option value="std">Standard</option><option value="wide">Full width</option></select></div>' +
    '<div class="sw"><div class="sub"><b>App icon</b><small>Shown in the header and browser tab, always in the color of the day</small></div><select class="f" id="stIcon" style="max-width:220px"><option value="anthony">St. Anthony (default)</option><option value="medal">Benedict medal</option></select></div>' +
    '<div class="sw"><div class="sub"><b>Fasting icons</b><small>A full fish marks a day of abstinence from meat. A half fish marks partial abstinence (meat once a day, at the main meal). “Fast” marks days of fasting.</small></div><span class="pair" style="display:flex;gap:12px;align-items:center">' + fishSvg("", false, 36) + fishSvg("", true, 36) + '</span></div>' +
    '<div class="sw"><div class="sub"><b>Icon preview</b><small>The icon follows the theme color. An installed app’s home-screen icon is fixed by your device; reinstall to change it.</small></div><span class="row" id="icoPrev"></span></div>' +
    '<div class="sw"><div class="sub"><b>Theme color</b><small>Default follows the liturgical color of the day. Pick any other color to keep it fixed.</small></div><select class="f" id="stLit" style="max-width:220px"><option value="today">Color of the day (default)</option><option value="green">Green</option><option value="violet">Violet</option><option value="rose">Rose</option><option value="red">Red</option><option value="blue">Blue (Marian)</option><option value="white">White (ivory)</option><option value="black">Black</option><option value="plain">Original deep green (no theme)</option></select></div>' +
    '<div class="sw"><div class="sub"><b>Blue on Marian feast days</b><small>With “Color of the day”, the theme turns blue on feasts of Our Lady (and the Theotokos in the Byzantine view).</small></div><select class="f" id="stMar" style="max-width:220px"><option value="on">On</option><option value="off">Off</option></select></div></div>' +
    '<h2 style="margin-top:24px">New or Traditional</h2><div class="card"><div class="sw"><div class="sub"><b>Default form</b><small>Calendar, readings and saint of the day open in this form</small></div><select class="f" id="stDef" style="max-width:220px"><option value="of">Ordinary Form (new)</option><option value="ef">Traditional (1962)</option><option value="ec">Byzantine (Eastern Catholic)</option></select></div>' +
    '<div class="sw"><div class="sub"><b>Show options for</b><small>Hide the other form’s toggles, calendar subscriptions and feast dates everywhere</small></div><select class="f" id="stShow" style="max-width:220px"><option value="both">Both forms</option><option value="ef">Traditional only</option><option value="of">New only</option></select></div><div class="sw"><div class="sub"><b>Melkite (Byzantine) option</b><small>Adds Byzantine to the New / Traditional button at the top, and to the toggles on Calendar, Readings and Prayers</small></div><select class="f" id="stEast" style="max-width:220px"><option value="on">On</option><option value="off">Off</option></select></div><div class="sw"><div class="sub"><b>Byzantine church</b><small>Ruthenian uses the full day-by-day calendar (saints, tone, readings, fasting). Melkite uses the Melkite calendar computed in this app, and lets you count Pascha by the Latin or the Julian date.</small></div><select class="f" id="stByz" style="max-width:220px"><option value="ru">Ruthenian</option><option value="mel">Melkite</option></select></div><div class="sw" id="stPaschRow"><div class="sub"><b>Pascha (Melkite)</b><small>Latin date is the same Sunday as Roman Easter. Julian date follows the old Paschalion (often later). Readings are only filled in for the Latin date.</small></div><select class="f" id="stPasch" style="max-width:220px"><option value="latin">Latin (Gregorian) date</option><option value="julian">Julian date</option></select></div></div>' +
    '<h2 style="margin-top:24px">Pages</h2><div class="card"><p class="meta" style="margin-top:0">Choose which pages appear in the menu and move them up or down. Home and Settings are always on.</p>' + '<div id="stPages"></div></div>' +
    '<h2 style="margin-top:24px">Editor’s choice</h2><div class="card">' + sw("stEd", "Show the editor’s choice", "The site’s editor can recommend prayers, Bible passages, saints, shop items, articles, podcasts and websites. Off by default.", !!S.editors) + '</div>' +
    '<div id="stExtra"></div><h2 style="margin-top:24px">Loading content</h2><div class="card">' + sw("stProxy", "Read articles and prayers inside the site", "Lets the site open articles, prayers and saints from other websites even when they don’t allow direct access.", S.proxy) +
    '</div>' +
    sw("stFav", "Show website icons in the Catholic Hub", "Small icons load one by one as you scroll. Turn off to avoid contacting icon servers.", S.favicons !== false) + '<details class="card" style="margin-top:24px"><summary><b>Something not loading?</b></summary><p class="meta">This checks each website the app uses and shows which ones can be reached.</p><button class="ghost" id="stCheck">' + ic("refresh") + ' Run check</button><div id="stCheckOut" class="list" style="margin-top:10px"></div></details>' +
    '<h2 style="margin-top:24px">Hidden sources</h2><div class="card">' + (muted.length ? '<div class="chips">' + muted.map((h) => '<button class="chip" data-un="' + esc(h) + '">' + ic("eyeoff") + " " + esc(h) + " " + ic("close") + "</button>").join("") + '</div><p class="meta">Tap one to show it again. You can also hide sources in the Catholic Hub.</p>' : '<p class="meta">Nothing is hidden. Use the eye icon in the Catholic Hub to hide a source.</p>') + "</div>" +
    '<h2 style="margin-top:24px">About</h2><div class="card"><p class="meta">St. Anthony’s Catholic Search is a free website for Catholics. Icons: GNOME Adwaita symbolic icons (CC-BY-SA 3.0 / LGPL 3.0). Calendar data: General Roman Calendar (Ordinary Form, USA) and the 1960 General Roman Calendar (1962 Missal). Third-party articles and prayers are shown for reading with a link to the original.</p><button class="ghost" id="stFix">' + ic("refresh") + ' Refresh the app</button> <button class="ghost" id="stReset">' + ic("refresh") + " Reset all settings</button></div>";
  $("stTheme").value = S.theme; $("stMar").value = S.marianBlue === false ? "off" : "on"; $("stLit").value = S.seasonal === false ? "plain" : (S.litColor || "today"); $("stIcon").value = S.icon; $("stDef").value = S.defForm; $("stShow").value = S.show; $("stEast").value = S.east === false ? "off" : "on"; $("stByz").value = S.byz === "mel" ? "mel" : "ru"; $("stPasch").value = (function(){ try{ return localStorage.getItem("sa_pasch") === "julian" ? "julian" : "latin"; }catch(e){ return "latin"; } })(); $("stPaschRow").style.display = S.byz === "mel" ? "" : "none"; $("stWide").value = S.wide ? "wide" : "std";
  const save = () => { saveS(); applyLit(); renderChrome(); homeDirty(); };
  $("stEng").onchange = () => { S.engine = $("stEng").value; $("stCustomRow").hidden = S.engine !== "custom"; save(); };
  $("stCustom").oninput = () => { S.custom = $("stCustom").value; save(); };
  $("stTheme").onchange = () => { S.theme = $("stTheme").value; save(); };
  $("stIcon").onchange = () => { S.icon = $("stIcon").value; save(); };
  $("stMar").onchange = () => { S.marianBlue = $("stMar").value !== "off"; save(); applyLit(); };
  $("stLit").onchange = () => { S.litColor = $("stLit").value; S.seasonal = true; save(); drawIcoPrev(); };
  const drawIcoPrev = async () => { await maskReady; const col = document.documentElement.dataset.lit || "green"; $("icoPrev").innerHTML = '<img alt="Benedict medal" width="40" height="40" src="' + medalIcon(col, 96) + '"><img alt="St. Anthony cross" width="40" height="40" src="' + anthonyIcon(col) + '">'; };
  drawIcoPrev();
  $("stFix").onclick = async () => { try{ if(navigator.serviceWorker){ (await navigator.serviceWorker.getRegistrations()).forEach((r) => r.unregister()); } if(window.caches){ (await caches.keys()).forEach((k) => caches.delete(k)); } }catch(e){} toast("Cleared. Reloading…"); setTimeout(() => location.reload(), 600); };
  $("stDef").onchange = () => { S.defForm = $("stDef").value; curForm = S.defForm; store("sa_form", curForm); save(); };
  $("stShow").onchange = () => { S.show = $("stShow").value; save(); renderChrome(); };
  $("stByz").onchange = () => { S.byz = $("stByz").value === "mel" ? "mel" : "ru"; save(); $("stPaschRow").style.display = S.byz === "mel" ? "" : "none"; renderChrome(); toast(S.byz === "mel" ? "Melkite calendar" : "Ruthenian calendar"); };
  $("stPasch").onchange = () => { try{ localStorage.setItem("sa_pasch", $("stPasch").value); }catch(e){} toast("Pascha: " + ($("stPasch").value === "julian" ? "Julian date" : "Latin date")); };
  $("stEast").onchange = () => { S.east = $("stEast").value !== "off"; save(); renderChrome(); };
  $("stWide").onchange = () => { S.wide = $("stWide").value === "wide"; save(); applyWide(); };
  $("stProxy").onchange = () => { S.proxy = $("stProxy").checked; save(); };
  $("stFav").onchange = () => { S.favicons = $("stFav").checked; save(); };
  $("stEd").onchange = () => { S.editors = $("stEd").checked; S.edTouched = true; edBtnSync(); save(); settingsExtras(root); edRender(); };
  settingsExtras(root); collapsify(root);
  drawPagesSetting(root, save);
  $("stCheck").onclick = runCheck;
  root.querySelectorAll("[data-un]").forEach((b) => b.onclick = () => { MUTED.delete(b.dataset.un); saveMuted(); SHOP.loading = null; SHOP.loaded = false; loadAllArticles(true); drawSettings(); });
  $("stReset").onclick = () => { if(confirm("Reset all settings and hidden sources?")){ ["sa_settings", "sa_muted", "sa_form", "sa_hub_custom"].forEach((k) => { try{ localStorage.removeItem(k); }catch(e){} }); location.reload(); } };
}
async function checkOne(url){
  try{ await tfetch(url, 9000); return ["ok", "Reachable directly"]; }
  catch(e){
    const d = whyOf(e); if(e.status === 404) return ["fail", url.indexOf("data/") === 0 ? "Not available yet" : "Not found (HTTP 404)"]; if(!S.proxy) return ["fail", "Direct: " + d + " (helpers are turned off)"];
    for(const p of proxyList()){ try{ const t = await tfetch(p.f(url), 10000); if(!looksBad(t)) return ["helper", "Works (through a helper)"]; }catch(_){} }
    return ["fail", "Can’t be reached right now (" + d + ")"];
  }
}
async function runCheck(){
  const out = $("stCheckOut"); const d = todayUTC(); const st = STORES.find((x) => x.kind === "shopify"); const fd = FEEDS[0];
  const T = [["Saved data (articles, shops, readings)", "data/manifest.json"], ["Douay-Rheims (thedouayrheims.com)", DRB + "/api/chapter/john/1"], ["Other Bibles (helloao.org)", HAO + "/available_translations.json"], ["Baltimore Catechisms (Project Gutenberg)", GUT(14552)], ["Catechism of the Catholic Church (scborromeo.org)", "https://www.scborromeo.org/ccc/para/1.htm"], ["Daily readings (catholic-readings-api)", RAPI + "/readings/" + d.getUTCFullYear() + "/" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()) + ".json"], ["Traditional Mass (Divinum Officium)", doUrl(d)], ["FishEaters prayers & saints", FE + "prayers.html"], ["New Advent saints", "https://www.newadvent.org/cathen/a.htm"], [st.name + " (shop catalog)", st.site + "/products.json?limit=1"], [fd.name + " (RSS feed)", fd.url]];
  out.innerHTML = ""; $("stCheck").disabled = true;
  for(const [name, url] of T){
    const row = document.createElement("div"); row.className = "item"; row.style.cursor = "default"; row.innerHTML = ic("refresh") + "<span><b>" + esc(name) + "</b><small>Checking…</small></span>"; out.append(row);
    const [k, msg] = await checkOne(url);
    row.innerHTML = ic(k === "ok" ? "check" : k === "helper" ? "info" : "warn") + "<span><b>" + esc(name) + "</b><small>" + esc(msg) + "</small></span>";
  }
  $("stCheck").disabled = false;
}
const homeDirty = () => { const h = $("p-home"); if(h) h.dataset.f = ""; };
inits.settings = () => drawSettings();

/* ---------- boot ---------- */
async function loadConfig(){
  try{ const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 3000); const r = await fetch("config.json?v=" + Date.now() % 1e7, { signal:ctl.signal, cache:"no-cache" }); clearTimeout(t); if(r.ok){ const c = await r.json(); if(c && typeof c.helper === "string") SITE.helper = c.helper.trim(); if(c && c.editors && typeof c.editors === "object") SITE.editors = c.editors; if(c && typeof c.editorsDefault === "boolean" && !S.edTouched){ S.editors = c.editorsDefault; try{ edBtnSync(); edRender(); const st = $("stEd"); if(st) st.checked = S.editors; }catch(_){} } } }catch(e){}
}
async function boot(){
  await loadConfig();
  buildNav(); initMenu(); applyLit(); renderChrome(); watchErrors(); topSearchInit(); edToggleBtn();
  $("formBtn").onclick = () => { const l = KINDS_ON(); setForm(l[(l.indexOf(kind()) + 1) % l.length]); };
  $("litBtn").onclick = () => go("calendar"); $("brand").onclick = () => go("home");
  $("themeBtn").onclick = () => { const dark = document.documentElement.dataset.theme === "dark"; S.theme = dark ? "light" : "dark"; saveS(); applyLit(); };
  window.addEventListener("hashchange", () => route());
  if(window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener && matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyLit);
  route(true); window.scrollTo(0, 0);
  if("serviceWorker" in navigator && /^https?:/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(() => {});
}

/* ---------- Podcasts ---------- */
const POD = { q:"", art:{}, eps:{}, feed:{} };
try{ POD.art = JSON.parse(localStorage.getItem("sa_pod") || "{}"); }catch(e){}
const podSave = () => { try{ localStorage.setItem("sa_pod", JSON.stringify(POD.art)); }catch(e){} };
const podKey = (p) => p[0];
const podWords = (t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !/^(the|with|and|show|podcast)$/.test(w));
async function podLookup(p){
  const k = podKey(p); const X = p[5] || {};
  if(POD.art[k] && POD.art[k].t > Date.now() - 30 * 864e5 && (!X.rss || POD.art[k].rss === X.rss)) return POD.art[k];
  const byId = X.id; let j = {}; try{ j = await getJSON(byId ? "https://itunes.apple.com/lookup?id=" + byId : "https://itunes.apple.com/search?media=podcast&limit=5&term=" + encodeURIComponent(p[4] || p[0]), { direct:true, ms:9000 }); }catch(e){ if(!X.rss) throw e; }
  const w = podWords(p[0]); let best = null;
  (j.results || []).forEach((r) => { const n = (r.collectionName || "").toLowerCase(); if(!best && (byId || (w.length && w.every((x) => n.includes(x))))) best = r; });
  const out = best ? { img:best.artworkUrl100 ? best.artworkUrl100.replace(/100x100/, "300x300") : "", apple:best.collectionViewUrl || "", rss:(p[5] && p[5].rss) || best.feedUrl || "", t:Date.now() } : { img:"", apple:"", rss:(p[5] && p[5].rss) || "", t:Date.now() };
  if(X.img && !out.img) out.img = X.img; if(X.rss) out.rss = X.rss;
  POD.art[k] = out; podSave(); return out;
}
const podSlug = (p) => p[0].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const podImg = (p, a) => (a && a.img) || "";
const podOwn = (p) => !!(p[5] && p[5].own);
function podCard(p, i, flag){
  const a = Object.assign({}, POD.art[podKey(p)] || {}, p[5] && p[5].rss ? { rss:p[5].rss } : {}); const own = podOwn(p), canPlay = (p[5] && p[5].eps) || a.rss;
  const apple = a.apple || (p[5] && p[5].id ? "https://podcasts.apple.com/us/podcast/id" + p[5].id : "https://podcasts.apple.com/us/search?term=" + encodeURIComponent(p[4] || p[0]));
  return '<div class="card pod" data-i="' + i + '"><div class="podart">' + (podImg(p, a) ? '<img src="' + esc(podImg(p, a)) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : ic("headphones")) + '</div><div class="podbody"><h3>' + esc(p[0]) + (flag ? ' <span class="chip" style="cursor:default">' + flag + "</span>" : "") + '</h3><div class="meta">' + esc(p[1]) + "</div><p>" + esc(p[2]) + '</p><div class="row">' +
    (canPlay ? '<a class="primary" href="#podcasts:' + podSlug(p) + '">' + ic("headphones") + " Episodes</a>" : "") +
    (own ? "" : '<a class="' + (canPlay ? "ghost" : "primary") + '" target="_blank" rel="noopener" href="' + esc(apple) + '">Apple Podcasts ↗</a><a class="ghost" target="_blank" rel="noopener" href="https://open.spotify.com/search/' + encodeURIComponent(p[4] || p[0]) + '">Spotify ↗</a>') +
    (p[3] ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(p[3]) + '">Website ↗</a>' : "") +
    (a.rss ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(a.rss) + '">RSS ↗</a>' : "") + '</div></div></div>';
}
function parseEpisodes(xml){
  const doc = new DOMParser().parseFromString(xml, "text/xml"); if(doc.querySelector("parsererror")) throw new Error("bad feed");
  return [...doc.querySelectorAll("item, entry")].map((it) => {
    const g = (t) => { const e = it.getElementsByTagName(t)[0]; return e ? e.textContent.trim() : ""; };
    let url = "", enc = it.getElementsByTagName("enclosure")[0]; if(enc) url = enc.getAttribute("url") || "";
    if(!url) [...it.getElementsByTagName("link")].forEach((l) => { if(l.getAttribute("rel") === "enclosure") url = l.getAttribute("href") || url; });
    url = url.replace(/^http:\/\//i, "https://");
    let dur = g("itunes:duration") || g("duration"); if(/^\d+$/.test(dur)) dur = +dur; else if(/^\d+(:\d+){1,2}$/.test(dur)) dur = dur.split(":").reduce((a, x) => a * 60 + +x, 0); else dur = 0;
    return { t:cleanText(g("title")), u:url, d:new Date(g("pubDate") || g("published") || g("updated") || 0).getTime() || 0, g:"", s:cleanText(g("description") || g("summary") || g("itunes:summary") || "").slice(0, 220), n:dur };
  }).filter((e) => e.t && /^https:\/\//.test(e.u));
}
async function podEpisodes(i){
  const p = PODCASTS[i]; let list = POD.eps[p[0]]; if(list) return list;
  if(p[5] && p[5].eps) list = p[5].eps.map((e) => ({ t:e[0], u:e[1], d:0, g:e[2], s:"", n:0, kf:!!e[3] }));
  else { let a = POD.art[podKey(p)]; if(p[5] && p[5].rss) a = Object.assign({}, a || {}, { rss:p[5].rss }); if(!a || !a.rss){ a = await podLookup(p); } if(!a.rss) throw new Error("no feed"); list = POD.feed[a.rss] || (POD.feed[a.rss] = parseEpisodes(await getText(a.rss, { ms:45000, check:(t) => /<(rss|feed)\b/i.test(t) })));
    const x = p[5]; if(x && x.only){ const re = new RegExp(x.only, "i"); list = list.filter((e) => re.test(e.t)); } else if(x && x.not){ const re = new RegExp(x.not, "i"); list = list.filter((e) => !re.test(e.t)); } }
  POD.eps[p[0]] = list; return list;
}
function podList(){
  const q = POD.q.trim().toLowerCase(); const ed = edList("podcasts").map((x) => String(x.title || x).toLowerCase());
  let list = PODCASTS.map((p, i) => ({ p, i, pick:S.editors && edOn("podcasts") && ed.some((e) => p[0].toLowerCase() === e) })).filter((x) => !q || fz(q, x.p[0] + " " + x.p[1] + " " + x.p[2]));
  return list.sort((a, b) => (b.pick - a.pick));
}
function drawPodList(){
  const box = $("podList"); if(!box) return; const list = podList();
  box.innerHTML = list.length ? '<div class="grid g2">' + list.map((x) => podCard(x.p, x.i, x.pick ? "★ Editor’s choice" : "")).join("") + "</div>" : '<div class="empty">No podcast matches “' + esc(POD.q) + "”.</div>";
}
async function fillPodArt(){
  for(const p of PODCASTS){
    if(!$("podList")) return; if(podOwn(p)) continue; const had = POD.art[podKey(p)];
    try{ const a = await podLookup(p); if((!had || !had.img) && a.img){ const i = PODCASTS.indexOf(p), el = document.querySelector('.pod[data-i="' + i + '"]'); if(el){ const pick = podList().find((x) => x.i === i); el.outerHTML = podCard(p, i, pick && pick.pick ? "★ Editor’s choice" : ""); } } }catch(e){}
  }
}
function drawPodcasts(){
  delete $("p-podcasts").dataset.show;
  $("p-podcasts").innerHTML = '<h1>Podcasts</h1><p class="lead">Catholic podcasts and where to find them. Press Episodes to listen here, or tap a link to open the show in your podcast app.</p><form class="field" id="poForm"><input class="f" id="poQ" value="' + esc(POD.q) + '" placeholder="Search podcasts" aria-label="Search podcasts"><button class="primary" type="submit">' + ic("search") + ' Search</button></form><div id="podList" style="margin-top:14px"></div><p class="meta">Cover art comes from Apple Podcasts and belongs to each show. Podcasts are not run by this site.</p>';
  $("poForm").onsubmit = (e) => { e.preventDefault(); POD.q = $("poQ").value; drawPodList(); };
  $("poQ").oninput = () => { POD.q = $("poQ").value; drawPodList(); };
  drawPodList(); fillPodArt();
}
inits.podcasts = (force, id, arg) => { if(arg && arg.indexOf("e=") === 0){ drawSharedEp(arg); return; } const pi = arg ? PODCASTS.findIndex((p) => podSlug(p) === arg) : -1; if(pi >= 0){ drawPodShow(pi); return; } if(!$("p-podcasts").innerHTML || force !== true || $("p-podcasts").dataset.show) drawPodcasts(); };
