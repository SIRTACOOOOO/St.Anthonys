/* ===================== core: helpers, settings, network, router ===================== */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const ic = (n, c) => '<svg class="i ' + (c || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
const store = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
const load = (k) => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
const jparse = (s, d) => { try{ const v = JSON.parse(s); return v == null ? d : v; }catch(e){ return d; } };
const S = Object.assign({ icon:"anthony", engine:"google", custom:"", proxy:true, theme:"auto", seasonal:true, proxyUrl:"", litColor:"today", defForm:"of", show:"both", editors:false, tabs:{ books:false }, pins:[] }, jparse(load("sa_settings"), {}));
if(S.iconV !== 2){ S.iconV = 2; S.icon = "anthony"; try{ store("sa_settings", JSON.stringify(S)); }catch(e){} }
const saveS = () => store("sa_settings", JSON.stringify(S));
let MUTED = new Set(jparse(load("sa_muted"), []));
const saveMuted = () => store("sa_muted", JSON.stringify([...MUTED]));
const hostOf = (u) => { try{ return new URL(u).hostname.replace(/^www\./, ""); }catch(e){ return ""; } };
const isMuted = (u) => MUTED.has(hostOf(u));
const pad = (n) => String(n).padStart(2, "0");
const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
function toast(t){ const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }
function cleanText(html){ return (new DOMParser().parseFromString(String(html || ""), "text/html").body.textContent || "").replace(/\s+/g, " ").trim(); }

/* ---- liturgical form (new / traditional) ---- */
let curForm = load("sa_form") || S.defForm;
const applyWide = () => document.documentElement.classList.toggle("wide", !!S.wide); applyWide();
const KINDS_ON = () => ["of", "ef", "ec"].filter((k) => k === "ec" ? S.east !== false : (S.show === "both" || S.show === k));
function kind(){ const l = KINDS_ON(); return l.indexOf(curForm) >= 0 ? curForm : l[0]; }
function form(){ return kind() === "ef" ? "ef" : "of"; }
function setForm(f){ curForm = f; store("sa_form", f); applyLit(); renderChrome(); route(true); }
const formName = (f) => f === "ef" ? "Traditional (1962)" : "Ordinary Form";
const todayUTC = () => { const n = new Date(); return Liturgy.U(n.getFullYear(), n.getMonth() + 1, n.getDate()); };
const dayInfo = (d, f) => Liturgy.compute(d, f || form());
/* Marian feast days (Roman, or Theotokos feasts in the Byzantine view) get a blue theme */
const MARIAN_RE = /(Blessed Virgin|Our Lady|Immaculate|Assumption|Annunciation|Visitation|Mary, (the )?(Holy )?Mother|Mother of God|Queenship|Sorrows|Rosary|Presentation of (the )?(Blessed )?Virgin|Dedication of (St\. )?Mary|Theotokos|Dormition|Guadalupe|Lourdes|Fatima|Mount Carmel|Help of Christians|Nativity of (the )?(Blessed Virgin )?Mary)/i;
function isMarianDay(d){
  try{
    const names = [dayInfo(d, "of").name, dayInfo(d, "ef").name]; if(typeof kind === "function" && kind() === "ec" && window.melDay) window.melDay(d, window.melHow ? window.melHow() : "latin").forEach((x) => names.push(x.name));
    return names.some((n) => n && MARIAN_RE.test(n) && !/Holy Family|Magdalene/i.test(n));
  }catch(e){ return false; }
}
const dotc = (c) => '<span class="dot c-' + c + '" title="' + c + '"></span>';

/* ---- theme ---- */
function applyLit(){
  const h = document.documentElement;
  const dark = S.theme === "dark" || (S.theme === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  h.dataset.theme = dark ? "dark" : "light";
  if(S.seasonal === false || S.litColor === "plain") delete h.dataset.lit; else h.dataset.lit = (S.litColor && S.litColor !== "today") ? S.litColor : (S.marianBlue !== false && isMarianDay(todayUTC()) ? "blue" : dayInfo(todayUTC()).color);
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = getComputedStyle(h).getPropertyValue("--brand").trim() || "#183b36";
  if(typeof applyIcon === "function") applyIcon();
}

/* ---- network: direct first, then helper services; limited concurrency, remembers which helpers are failing, explains failures ---- */
const NET = { inflight:0, waiting:[], max:6, health:{}, last:null };
const PROXIES = [
  { id:"allorigins", f:(u) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u) },
  { id:"codetabs", f:(u) => "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(u) },
  { id:"corsproxy", f:(u) => "https://corsproxy.io/?url=" + encodeURIComponent(u) }
];
const SITE = { helper:"" };   // filled from config.json — the site owner’s own Cloudflare helper, used for everyone
const helperFn = (h) => (u) => h.indexOf("%s") >= 0 ? h.replace("%s", encodeURIComponent(u)) : h + (h.indexOf("?") >= 0 ? "" : "?url=") + encodeURIComponent(u);
function proxyList(){
  const l = []; const mine = (S.proxyUrl || "").trim();
  if(/^https:\/\//i.test(SITE.helper)) l.push({ id:"site helper", f:helperFn(SITE.helper) });
  if(/^https:\/\//i.test(mine)) l.push({ id:"your helper", f:(u) => mine.indexOf("%s") >= 0 ? mine.replace("%s", encodeURIComponent(u)) : mine + encodeURIComponent(u) });
  return l.concat(PROXIES);
}
class NetError extends Error { constructor(url, reasons){ super("Couldn’t load " + url); this.url = url; this.reasons = reasons || []; } }
const whyOf = (e) => e && e.name === "AbortError" ? "timed out" : e && e.status === 429 ? "rate limited (HTTP 429)" : e && e.status ? "HTTP " + e.status : e && e.message === "empty" ? "empty reply" : e && e.message === "bad" ? "unexpected reply" : "blocked by the site, or no connection";
async function slot(fn){
  if(NET.inflight >= NET.max) await new Promise((r) => NET.waiting.push(r));
  NET.inflight++; try{ return await fn(); } finally{ NET.inflight--; const n = NET.waiting.shift(); if(n) n(); }
}
async function tfetch(url, ms){
  return slot(async () => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms || 12000);
    try{ const r = await fetch(url, { signal: ctl.signal }); if(!r.ok){ const e = new Error("HTTP " + r.status); e.status = r.status; throw e; } return await r.text(); }
    finally{ clearTimeout(t); }
  });
}
const pDown = (id) => { const h = NET.health[id]; return h && h.until > Date.now(); };
const pBad = (id) => { const h = NET.health[id] = NET.health[id] || { fails:0, until:0 }; if(++h.fails >= 2) h.until = Date.now() + 3 * 60000; };
const pOk = (id) => { NET.health[id] = { fails:0, until:0 }; };
const looksBad = (t) => !t || t.length < 20 || /^\s*(error|too many requests|rate limit|access denied)/i.test(t) || /<title>[^<]*(just a moment|attention required|access denied|403 forbidden)/i.test(t.slice(0, 600));
async function getText(url, opt){
  opt = opt || {}; const reasons = [];
  try{ const t = await tfetch(url, opt.ms); if(opt.check && !opt.check(t)) throw new Error("bad"); return t; }
  catch(e){ reasons.push("direct: " + whyOf(e)); if(e.status === 404 || e.status === 410){ const ne = new NetError(url, reasons); ne.notFound = true; if(!opt.direct) NET.last = { t:Date.now(), err:ne }; throw ne; } }
  if(!opt.direct && S.proxy){
    let list = proxyList().filter((p) => !pDown(p.id)); if(!list.length) list = proxyList();
    for(const p of list){
      try{ const t = await tfetch(p.f(url), opt.ms || 15000); if(looksBad(t) || (opt.check && !opt.check(t))) throw new Error("bad"); pOk(p.id); return t; }
      catch(e){ pBad(p.id); reasons.push(p.id + ": " + whyOf(e)); }
    }
  }
  const err = new NetError(url, reasons); if(!opt.direct) NET.last = { t:Date.now(), err }; throw err;
}
function netWhy(){
  if(navigator.onLine === false) return "You appear to be offline.";
  const n = NET.last; if(!n || Date.now() - n.t > 120000) return "";
  if(n.err.notFound) return "The source says that page doesn’t exist.";
  return "Tried " + n.err.reasons.join("; ") + ".";
}
function retryAll(){ NET.health = {}; NET.last = null; if(typeof SHOP !== "undefined"){ SHOP.loading = null; SHOP.loaded = false; } if(typeof ART !== "undefined"){ ART.loading = null; ART.loaded = false; } route(true); }
function decorateErr(el){
  if(el.dataset.why) return; el.dataset.why = "1"; const w = netWhy();
  el.insertAdjacentHTML("beforeend", (w ? '<div class="meta why" style="margin-top:6px">' + esc(w) + "</div>" : "") + '<div class="row" style="margin-top:8px"><button class="ghost" data-retry>' + ic("refresh") + " Try again</button></div>");
  el.querySelector("[data-retry]").onclick = retryAll;
}
function watchErrors(){
  const m = document.querySelector("main"); if(!m || !window.MutationObserver) return;
  new MutationObserver((ms) => ms.forEach((x) => x.addedNodes.forEach((n) => { if(n.nodeType !== 1) return; if(n.matches(".err")) decorateErr(n); n.querySelectorAll && n.querySelectorAll(".err").forEach(decorateErr); }))).observe(m, { childList:true, subtree:true });
}
const getJSON = async (u, o) => JSON.parse(await getText(u, o));
const cache = new Map();
function memo(key, fn){ if(!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; })); return cache.get(key); }
const snap = (name) => memo("snap" + name, () => getJSON("data/" + name + ".json", { direct:true, ms:6000 })).catch(() => null);

/* ---- sanitizer for reader views (third-party text is shown only in the visitor's browser) ---- */
const OKTAG = new Set("P A STRONG B EM I U UL OL LI BLOCKQUOTE H1 H2 H3 H4 IMG FIGURE FIGCAPTION BR SUP SUB TABLE THEAD TBODY TR TD TH HR PRE CODE SPAN DIV".split(" "));
function clean(html, base){
  const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed,form,nav,header,footer,aside,noscript,svg,button,select,input,textarea,link,meta,[class*=share],[class*=social],[class*=related],[class*=comment],[id*=comment],[class*=newsletter],[class*=advert],[id*=advert],[class*=sidebar]").forEach((e) => e.remove());
  const abs = (u) => { try{ return new URL(u, base || location.href).href; }catch(e){ return ""; } };
  const walk = (n) => {
    let out = "";
    n.childNodes.forEach((c) => {
      if(c.nodeType === 3){ out += esc(c.nodeValue); return; }
      if(c.nodeType !== 1) return;
      let t = c.tagName; const inner = walk(c);
      if(!OKTAG.has(t)) { out += inner; return; }
      if(t === "SPAN" || t === "DIV") { out += (t === "DIV" && inner.trim() ? "<p>" + inner + "</p>" : inner); return; }
      if(t === "H1") t = "H2"; else if(t === "H2") t = "H3";
      const tag = t.toLowerCase();
      if(tag === "br" || tag === "hr") { out += "<" + tag + ">"; return; }
      if(tag === "img"){ const s = abs(c.getAttribute("src") || c.getAttribute("data-src") || ""); if(/^https:/.test(s)) out += '<img src="' + esc(s) + '" alt="' + esc(c.getAttribute("alt") || "") + '" loading="lazy" referrerpolicy="no-referrer">'; return; }
      if(tag === "a"){ const h = abs(c.getAttribute("href") || ""); if(/^(https?:|mailto:)/.test(h)) out += '<a href="' + esc(h) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>"; else out += inner; return; }
      if(!inner.trim() && tag !== "td") return;
      out += "<" + tag + ">" + inner + "</" + tag + ">";
    });
    return out;
  };
  return walk(doc.body);
}
function mainOf(html, sel){
  const doc = new DOMParser().parseFromString(html, "text/html");
  for(const s of sel || []){ const e = doc.querySelector(s); if(e && e.textContent.trim().length > 200) return e.innerHTML; }
  // heuristic: the element with the most paragraph text
  let best = null, bl = 0;
  doc.querySelectorAll("article,main,div,section,td").forEach((e) => { const l = [...e.children].filter((x) => x.tagName === "P").reduce((a, p) => a + p.textContent.length, 0); if(l > bl){ bl = l; best = e; } });
  return best ? best.innerHTML : (doc.body ? doc.body.innerHTML : "");
}

/* ---- search engines ---- */
const ENGINES = {
  google:{ name:"Google", url:"https://www.google.com/search?q=%s" }, ddg:{ name:"DuckDuckGo", url:"https://duckduckgo.com/?q=%s" },
  bing:{ name:"Bing", url:"https://www.bing.com/search?q=%s" }, brave:{ name:"Brave Search", url:"https://search.brave.com/search?q=%s" },
  startpage:{ name:"Startpage", url:"https://www.startpage.com/do/search?q=%s" }, ecosia:{ name:"Ecosia", url:"https://www.ecosia.org/search?q=%s" },
  yahoo:{ name:"Yahoo", url:"https://search.yahoo.com/search?p=%s" }, custom:{ name:"Custom", url:"" }
};
function engine(){ const e = ENGINES[S.engine] || ENGINES.google; if(S.engine === "custom"){ let n = "Custom"; try{ n = new URL(S.custom.replace("%s", "x")).hostname.replace(/^www\./, ""); }catch(_){} return { name:n, url:S.custom || ENGINES.google.url }; } return e; }
const searchUrl = (q) => engine().url.replace("%s", encodeURIComponent(q));
const webSearch = (q) => window.open(searchUrl(q), "_blank", "noopener");
const siteSearchWeb = (domain, q) => webSearch("site:" + domain + " " + q);

/* ---- share ---- */
async function share(title, text, hash, custom){
  const url = custom || (location.origin + location.pathname + (hash ? "#" + hash : ""));
  try{ if(navigator.share){ await navigator.share({ title, text, url }); return; } }catch(e){ if(e && e.name === "AbortError") return; }
  try{ await navigator.clipboard.writeText(text + "\n" + url); toast("Copied to clipboard"); }catch(e){ prompt("Copy this:", text + "\n" + url); }
}

/* ---- app icons: Benedict medal or St. Anthony cross, in the color of the day (all inside this file) ---- */
const ICON_COL = {
  green:{ tile:"#183b36", ink:"#14302b", disc:"#d9b76c", ring:"#c9a45c", cross:"#f5eedf", dot:"#d6b36e" }, violet:{ tile:"#40285f", ink:"#2e1c47", disc:"#d9b76c", ring:"#c9a45c", cross:"#f5eedf", dot:"#d6b36e" },
  rose:{ tile:"#8a3f63", ink:"#5f2644", disc:"#e2c27a", ring:"#d2ae66", cross:"#f8eee4", dot:"#e2c27a" }, red:{ tile:"#7a1f24", ink:"#52141a", disc:"#d9b76c", ring:"#c9a45c", cross:"#f5eedf", dot:"#d6b36e" },
  white:{ tile:"#efe6cf", ink:"#5b4417", disc:"#d9b76c", ring:"#b8913f", cross:"#5b4417", dot:"#b8913f" }, black:{ tile:"#1c1c1f", ink:"#18181a", disc:"#cfae66", ring:"#b8913f", cross:"#f0e8d6", dot:"#cfae66" },
  blue:{ tile:"#1f3f7a", ink:"#142c58", disc:"#d9b76c", ring:"#c9a45c", cross:"#f5f7ff", dot:"#d6b36e" }
};
const MEDAL_MASK = "data:image/png;base64,/*MASK*/";
let maskImg = null;
const maskReady = new Promise((res) => { const i = new Image(); i.onload = () => { maskImg = i; res(); }; i.onerror = res; i.src = MEDAL_MASK; });
const hx2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function anthonyIcon(col){ return "icons/anthony-" + (ICON_COL[col] ? col : "green") + ".svg"; }
function medalIcon(col, size){
  const c = ICON_COL[col] || ICON_COL.green; const S = size || 128, cv = document.createElement("canvas"); cv.width = cv.height = S; const x = cv.getContext("2d");
  const rr = S * .22; x.fillStyle = c.tile; x.beginPath(); x.roundRect ? x.roundRect(0, 0, S, S, rr) : x.rect(0, 0, S, S); x.fill();
  const dm = S * .8; x.strokeStyle = c.ring; x.lineWidth = Math.max(1, S * .012); x.beginPath(); x.arc(S / 2, S / 2, dm * .53, 0, 7); x.stroke();
  if(!maskImg) return cv.toDataURL();
  const m = document.createElement("canvas"); m.width = m.height = 176; const mx = m.getContext("2d"); mx.drawImage(maskImg, 0, 0, 176, 176);
  const d = mx.getImageData(0, 0, 176, 176), ink = hx2(c.ink), pap = hx2(c.disc);
  for(let i = 0; i < d.data.length; i += 4){ let a = d.data[i] / 255; a = Math.min(1, Math.max(0, (a - .12) / .76)); for(let k = 0; k < 3; k++) d.data[i + k] = ink[k] * (1 - a) + pap[k] * a; d.data[i + 3] = 255; }
  mx.putImageData(d, 0, 0); x.save(); x.beginPath(); x.arc(S / 2, S / 2, dm * .5 * .985, 0, 7); x.clip(); x.imageSmoothingQuality = "high"; x.drawImage(m, (S - dm) / 2, (S - dm) / 2, dm, dm); x.restore();
  return cv.toDataURL("image/png");
}
async function applyIcon(){
  const col = document.documentElement.dataset.lit || "green"; await maskReady;
  const url = S.icon === "anthony" ? anthonyIcon(col) : medalIcon(col, 128);
  const b = $("brandIcon"); if(b) b.src = url; document.querySelectorAll(".heroIcon").forEach((h) => h.src = url);
  let l = document.querySelector('link[rel="icon"]'); if(l){ l.type = S.icon === "anthony" ? "image/svg+xml" : "image/png"; l.href = S.icon === "anthony" ? url : medalIcon(col, 64); }
  const a = document.querySelector('link[rel="apple-touch-icon"]'); if(a && S.icon !== "anthony") a.href = medalIcon(col, 180);
}
/* ---- menu (hamburger): drawer on phones, collapsible side bar on computers ---- */
const isNarrow = () => window.matchMedia("(max-width: 860px)").matches;
function setMenu(open){
  if(isNarrow()){ document.body.classList.toggle("nav-open", open); } else { document.body.classList.toggle("nav-collapsed", !open); store("sa_nav", open ? "open" : "closed"); }
  const b = $("menuBtn"); if(b) b.setAttribute("aria-expanded", String(open));
}
const menuIsOpen = () => isNarrow() ? document.body.classList.contains("nav-open") : !document.body.classList.contains("nav-collapsed");
function initMenu(){
  if(!isNarrow() && load("sa_nav") === "closed") document.body.classList.add("nav-collapsed");
  $("menuBtn").setAttribute("aria-expanded", String(menuIsOpen()));
  $("menuBtn").onclick = () => setMenu(!menuIsOpen()); $("navBack").onclick = () => setMenu(false);
  document.addEventListener("keydown", (e) => { if(e.key === "Escape" && isNarrow()) setMenu(false); });
  window.addEventListener("resize", () => { if(!isNarrow()) document.body.classList.remove("nav-open"); $("menuBtn").setAttribute("aria-expanded", String(menuIsOpen())); });
}

/* ---- router ---- */
const PAGES = [
  ["home","Home","home",""],["calendar","Calendar","calendar","Today"],["readings","Daily Readings","book","Today"],["prayers","Prayers","heart","Pray & Read"],["bible","Bible","book","Pray & Read"],
  ["catechism","Catechism","docs","Pray & Read"],["saints","Saints","star","Discover"],["shopping","Shopping","box","Discover"],["articles","Articles","article","Discover"],["mass","Find a Church","church","Discover"],["podcasts","Podcasts","headphones","Discover"],["books","Books","docs","Discover"],["miracles","Eucharistic Miracles","star","Discover"],["youtube","YouTube","play","Discover"],
  ["mine","Our Articles","edit","Discover"],["hub","Catholic Hub","network","Discover"],["settings","Settings","settings",""]
];

/* ---------- Fuzzy search: forgives typos, accents and word order ---------- */
function fzNorm(s){ return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
function fzLev(a, b, max){
  if(Math.abs(a.length - b.length) > max) return max + 1; let prev = []; for(let j = 0; j <= b.length; j++) prev[j] = j;
  for(let i = 1; i <= a.length; i++){ const cur = [i]; let low = i; for(let j = 1; j <= b.length; j++){ const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); cur[j] = v; if(v < low) low = v; } if(low > max) return max + 1; prev = cur; }
  return prev[b.length];
}
function fzScore(q, text){
  const qt = fzNorm(q).split(" ").filter(Boolean); if(!qt.length) return 1; const t = fzNorm(text), words = t.split(" "); let score = 0;
  for(const w of qt){
    if(t.indexOf(w) >= 0){ score += words.indexOf(w) >= 0 ? 3 : 2; continue; }
    if(w.length >= 4){ const max = w.length >= 8 ? 2 : 1; let ok = false; for(const x of words){ if(Math.abs(x.length - w.length) <= max && fzLev(w, x, max) <= max){ ok = true; break; } if(x.length > w.length && fzLev(w, x.slice(0, w.length), max) <= max){ ok = true; break; } } if(ok){ score += 1; continue; } }
    return 0;
  }
  return score;
}
const fz = (q, text) => fzScore(q, text) > 0;

const inits = {};
const tabOn = (id) => id === "home" || id === "settings" || (S.tabs && id in S.tabs ? !!S.tabs[id] : id !== "notes");
function orderedPages(){ const ord = S.navOrder || [], groups = []; PAGES.forEach((p) => { if(groups.indexOf(p[3]) < 0) groups.push(p[3]); }); const out = []; groups.forEach((g) => { PAGES.filter((p) => p[3] === g).map((p, i) => ({ p, k:ord.indexOf(p[0]) < 0 ? 1e3 + i : ord.indexOf(p[0]) })).sort((a, b) => a.k - b.k).forEach((x) => out.push(x.p)); }); return out; }
function buildNav(){
  const n = $("side"); let g = null, h = "";
  orderedPages().filter((p) => tabOn(p[0])).forEach((p) => { if(p[3] !== g){ g = p[3]; if(g) h += '<div class="grp">' + g + "</div>"; } h += '<button data-p="' + p[0] + '">' + ic(p[2]) + "<span>" + p[1] + "</span></button>"; });
  n.innerHTML = h; n.querySelectorAll("button").forEach((b) => b.onclick = () => { go(b.dataset.p); if(isNarrow()) setMenu(false); });
}
function go(id, arg){ location.hash = arg ? id + ":" + arg : id; }
function route(force){
  const raw = decodeURIComponent((location.hash || "#home").slice(1)); const i = raw.indexOf(":");
  const id = i > 0 ? raw.slice(0, i) : raw, arg = i > 0 ? raw.slice(i + 1) : "";
  let page = id; if(id === "ccc") page = "catechism"; else if(id === "saint") page = "saints"; else if(id === "prayer") page = "prayers"; else if(id === "latinmass") page = "mass";
  if(!PAGES.some((p) => p[0] === page) || !tabOn(page)) page = "home";
  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("on", p.id === "p-" + page));
  document.querySelectorAll("#side button").forEach((b) => { if(b.dataset.p === page) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  if(inits[page]) inits[page](force, id, arg);
  if(typeof edRender === "function") edRender(page);
  if(!force) window.scrollTo(0, 0);
}
function edBtnSync(){ const b = $("edBtn"); if(!b) return; if(!b.innerHTML) b.innerHTML = ic("star"); b.hidden = !S.edBtn; b.setAttribute("aria-pressed", S.editors ? "true" : "false"); b.title = S.editors ? "Editor’s choice is on. Tap to turn it off." : "Editor’s choice is off. Tap to turn it on."; }
function renderChrome(){ edBtnSync();
  const k = kind(), kl = KINDS_ON();
  $("formBtn").hidden = kl.length < 2; $("formBtn").innerHTML = ic("church") + "<span>" + (k === "ef" ? "Traditional" : k === "ec" ? "Byzantine" : "New") + "</span>";
  $("formBtn").setAttribute("aria-pressed", k === "of" ? "false" : "true");
  $("formBtn").title = "Tap to change: " + kl.map((x) => x === "ef" ? "Traditional (1962)" : x === "ec" ? "Byzantine Catholic" : "New (Ordinary Form)").join(" → ") + " → …";
  const t = dayInfo(todayUTC());
  $("litBtn").innerHTML = dotc(t.color) + "<span>" + cap(t.color) + "</span>"; $("litBtn").title = t.name;
}
