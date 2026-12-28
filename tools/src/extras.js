/* ---------- Editor's choice (set in config.json, shown only when the visitor turns it on in Settings) ---------- */
function edList(kind){ const v = SITE.editors && SITE.editors[kind]; return Array.isArray(v) ? v.filter((x) => x != null && x !== "") : []; }
const ED_ALL = ["prayers", "bible", "catechism", "saints", "shopItems", "shopStores", "articles", "writers", "podcasts", "episodes", "youtube", "hub"];
const ED_PAGES = { home:ED_ALL, prayers:["prayers"], bible:["bible"], catechism:["catechism"], saints:["saints"], shopping:["shopItems", "shopStores"], articles:["articles", "writers"] };
const ED_LABEL = { prayers:"Prayers", bible:"Bible", catechism:"Catechism", saints:"Saints", shopItems:"Shop picks", shopStores:"Stores we like", articles:"Articles", writers:"Writers", podcasts:"Podcasts", episodes:"Episodes", youtube:"YouTube", hub:"Catholic Hub" };
const edOn = (k) => !S.edKinds || S.edKinds[k] !== false;
const edHttp = (u) => { try{ const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ""; }catch(e){ return ""; } };
function edItems(kind){
  const out = [];
  edList(kind).forEach((raw) => {
    const o = typeof raw === "string" ? { title:raw } : raw; let title = String(o.title || o.name || o.ref || o.url || "").trim(); const url = edHttp(o.url); let act = null, label = title, note = o.note || "";
    if(kind === "prayers"){ let latin = !!o.latin || /\blatin\b/i.test(o.lang || ""); if(/\s*\(?\blatin\)?\s*$/i.test(title)){ latin = true; title = title.replace(/\s*\(?\blatin\)?\s*$/i, "").trim(); } const lc = title.toLowerCase(); const pr = PRAYERS.find((x) => x.id === lc || x.t.toLowerCase() === lc || x.t.toLowerCase().includes(lc)); if(pr){ label = pr.t + (latin ? " (Latin)" : ""); act = () => { PR.lang = latin ? "la" : "en"; PR.src = "built"; go("prayer", pr.id); }; } }
    else if(kind === "bible"){ act = () => go("bible", title); }
    else if(kind === "catechism"){ const m = title.match(/(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?/); if(m && /ccc|catechism of the catholic|^\d/i.test(title)){ act = () => go("ccc", m[1] + (m[2] ? "-" + m[2] : "")); } }
    else if(kind === "saints"){ act = () => go("saint", encodeURIComponent(title)); }
    else if(kind === "writers"){ act = () => { go("articles"); let n = 0; const t = setInterval(() => { const s = $("arSrc"); if((s && [...s.options].some((op) => op.value === title)) || ++n > 40){ clearInterval(t); if(s){ s.value = title; s.dispatchEvent(new Event("change")); } } }, 250); }; }
    else if(kind === "shopStores"){ const st = STORES.find((x) => x.id === title.toLowerCase() || x.name.toLowerCase() === title.toLowerCase()); if(st){ label = st.name; out.push({ label, href:st.site, note }); return; } }
    else if(kind === "articles" && !url){ const mf = o.mine ? String(o.mine) : ""; const tl = title.toLowerCase(); act = async () => { const items = await loadAllArticles(); const a = items.find((x) => x.mine && ((mf && x.id === "mine:" + mf) || x.title.toLowerCase() === tl)); if(a) openArticle(a); else go("mine"); }; label = title; }
    else if(kind === "articles" && url){ label = o.title || hostOf(url); act = () => openArticle({ id:"ed:" + url, title:label, link:url, source:hostOf(url), host:hostOf(url), date:0, excerpt:"", content:"", mine:false }); }
    else if(kind === "podcasts"){ const pd = PODCASTS.find((x) => x[0].toLowerCase() === title.toLowerCase()); if(pd){ label = pd[0]; act = () => go("podcasts", podSlug(pd)); } }
    else if(kind === "episodes" && url){ const sh = String(o.show || ""); const pd = PODCASTS.find((x) => x[0].toLowerCase() === sh.toLowerCase()); const ar = pd ? (POD.art[podKey(pd)] || {}) : {}; label = title + (sh ? " — " + sh : ""); act = () => playEp({ t:title, u:url.replace(/^http:/i, "https:"), show:sh, img:pd ? podImg(pd, ar) : "" }, []); }
    else if(kind === "youtube"){ const yc = YT_CH.find((x) => x[0].toLowerCase() === title.toLowerCase()); if(yc){ out.push({ label:yc[0], href:ytUrl(yc), note }); return; } }
    else if(kind === "hub"){ const hi = hubItems().find((x) => x.n.toLowerCase() === title.toLowerCase() || (x.u && url && hostOf(x.u) === hostOf(url))); if(hi){ label = hi.n; if(hi.u){ out.push({ label, href:hi.u, note }); return; } } }
    if(!act && url){ out.push({ label:label === url ? hostOf(url) : label, href:url, img:edHttp(o.img), price:o.price || "", note }); return; }
    if(act) out.push({ label, act, note, img:edHttp(o.img), price:o.price || "" });
    else if(label) out.push({ label, search:true, note });
  });
  return out;
}
function edBody(kinds){
  let html = "", n = 0;
  kinds.filter(edOn).forEach((k) => { const items = edItems(k); if(!items.length) return; n += items.length;
    html += '<div class="edrow"><b>' + ED_LABEL[k] + ':</b> ' + items.map((it, i) => it.href ? '<a class="chip edchip" target="_blank" rel="noopener" href="' + esc(it.href) + '">' + (it.img ? '<img src="' + esc(it.img) + '" alt="" width="22" height="22" loading="lazy" referrerpolicy="no-referrer"> ' : "") + esc(it.label) + (it.price ? " · " + esc(it.price) : "") + " ↗</a>" : '<button class="chip edchip" data-k="' + k + '" data-i="' + i + '">' + esc(it.label) + "</button>").join(" ") + "</div>"; });
  return n ? '<div class="card edcard"><div class="kicker">★ Editor’s choice</div>' + html + "</div>" : "";
}
function edBind(box){ box.querySelectorAll("button[data-k]").forEach((b) => b.onclick = () => { const it = edItems(b.dataset.k)[+b.dataset.i]; if(it && it.act) it.act(); else if(it && it.search) webSearch(it.label); }); }
const edSideOK = () => !!S.editors && !!S.edSide && window.innerWidth >= 1280;
let EDPAGE = "home";
function edRender(page){
  if(page) EDPAGE = page; page = EDPAGE;
  document.querySelectorAll(".edstrip").forEach((e) => { e.hidden = true; });
  let aside = $("edAside"); if(!aside){ aside = document.createElement("aside"); aside.id = "edAside"; aside.hidden = true; aside.setAttribute("aria-label", "Editor’s choice"); document.body.appendChild(aside); }
  aside.hidden = true; document.body.classList.remove("edside-on");
  const hEd = $("hEd"); if(hEd) hEd.innerHTML = "";
  if(!S.editors) return; const kinds = ED_PAGES[page]; if(!kinds) return;
  const html = edBody(kinds); if(!html) return;
  if(edSideOK()){ aside.innerHTML = html; aside.hidden = false; document.body.classList.add("edside-on"); edBind(aside); return; }
  if(page === "home"){ if(hEd){ hEd.innerHTML = html; edBind(hEd); } return; }
  const sec = $("p-" + page); if(!sec) return;
  let box = $("ed-" + page); if(!box){ box = document.createElement("div"); box.id = "ed-" + page; box.className = "edstrip"; sec.parentNode.insertBefore(box, sec); }
  box.hidden = false; box.innerHTML = html; edBind(box);
}
window.addEventListener("resize", () => { clearTimeout(edRender.t); edRender.t = setTimeout(() => edRender(), 200); });

/* ---------- Audio player (one player for the whole site) ---------- */
/* Adwaita (GNOME) symbolic play / pause icons */
const AD_PLAY = '<svg class="adw" viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M4.2 2.6v10.8c0 .55.6.88 1.07.6l8.6-5.4a.7.7 0 0 0 0-1.2l-8.6-5.4a.7.7 0 0 0-1.07.6z"/></svg>';
const AD_PAUSE = '<svg class="adw" viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3.6 2h2.8c.33 0 .6.27.6.6v10.8c0 .33-.27.6-.6.6H3.6a.6.6 0 0 1-.6-.6V2.6c0-.33.27-.6.6-.6zm6 0h2.8c.33 0 .6.27.6.6v10.8c0 .33-.27.6-.6.6H9.6a.6.6 0 0 1-.6-.6V2.6c0-.33.27-.6.6-.6z"/></svg>';
const PLY = { au:null, cur:null, list:[], bar:null };
const fmtT = (t) => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
const posGet = () => { try{ return JSON.parse(localStorage.getItem("sa_pos") || "{}"); }catch(e){ return {}; } };
const posSet = (u, t) => { try{ const m = posGet(); delete m[u]; m[u] = Math.floor(t); const k = Object.keys(m); if(k.length > 150) delete m[k[0]]; localStorage.setItem("sa_pos", JSON.stringify(m)); }catch(e){} };
function initPlayer(){
  if(PLY.bar) return; const bar = document.createElement("div"); bar.id = "player"; bar.hidden = true; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Audio player");
  bar.innerHTML = '<div class="plart" id="plArt"></div><div class="pltxt"><b id="plT"></b><small id="plS"></small></div>' +
    '<div class="plctl"><button class="plb" id="plBack" aria-label="Back 15 seconds" title="Back 15 seconds">⟲<small>15</small></button><button class="plb plplay" id="plPlay" aria-label="Play or pause">' + AD_PLAY + '</button><button class="plb" id="plFwd" aria-label="Forward 30 seconds" title="Forward 30 seconds">⟳<small>30</small></button></div>' +
    '<div class="plseek"><span id="plCur">0:00</span><input type="range" id="plRange" min="0" max="1000" value="0" aria-label="Seek"><span id="plDur">0:00</span></div>' +
    '<select id="plSpd" aria-label="Speed"><option value="0.8">0.8×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select><button class="plb" id="plX" aria-label="Close player">✕</button>';
  document.body.appendChild(bar); PLY.bar = bar; const au = PLY.au = new Audio(); au.preload = "none";
  const R = $("plRange"); let drag = false;
  au.addEventListener("timeupdate", () => { if(!drag && au.duration) R.value = Math.round(au.currentTime / au.duration * 1000); $("plCur").textContent = fmtT(au.currentTime); $("plDur").textContent = au.duration && isFinite(au.duration) ? fmtT(au.duration) : ""; if(PLY.cur && Math.floor(au.currentTime) % 5 === 0) posSet(PLY.cur.u, au.currentTime); if("mediaSession" in navigator && au.duration && isFinite(au.duration)){ try{ navigator.mediaSession.setPositionState({ duration:au.duration, position:au.currentTime, playbackRate:au.playbackRate }); }catch(e){} } });
  const sync = () => { $("plPlay").innerHTML = au.paused ? AD_PLAY : AD_PAUSE; document.querySelectorAll("[data-ep]").forEach((r) => r.classList.toggle("on", !!PLY.cur && r.dataset.ep === PLY.cur.u)); document.querySelectorAll("[data-epp]").forEach((b) => { const on = !!PLY.cur && b.dataset.epp === PLY.cur.u && !au.paused; b.textContent = on ? "⏸" : "▶"; b.setAttribute("aria-label", on ? "Pause" : "Play"); }); };
  au.addEventListener("play", sync); au.addEventListener("pause", sync); au.addEventListener("loadedmetadata", () => { if(PLY.cur && PLY.cur.resume && isFinite(au.duration)){ au.currentTime = Math.min(PLY.cur.resume, au.duration - 5); PLY.cur.resume = 0; } });
  au.addEventListener("ended", () => { if(PLY.cur) posSet(PLY.cur.u, 0); const i = PLY.list.findIndex((e) => e.u === (PLY.cur || {}).u); if(i >= 0 && PLY.list[i + 1]) playEp(PLY.list[i + 1], PLY.list); });
  au.addEventListener("error", () => { toast("This audio couldn’t be played. Try the show’s website."); });
  $("plPlay").onclick = () => { if(au.paused) au.play().catch(() => {}); else au.pause(); };
  $("plBack").onclick = () => { au.currentTime = Math.max(0, au.currentTime - 15); }; $("plFwd").onclick = () => { au.currentTime = Math.min(au.duration || 1e9, au.currentTime + 30); };
  R.oninput = () => { drag = true; $("plCur").textContent = fmtT(au.duration * R.value / 1000); }; R.onchange = () => { if(au.duration) au.currentTime = au.duration * R.value / 1000; drag = false; };
  $("plSpd").onchange = () => { au.playbackRate = +$("plSpd").value; try{ localStorage.setItem("sa_spd", $("plSpd").value); }catch(e){} };
  $("plX").onclick = () => { au.pause(); PLY.cur = null; bar.hidden = true; document.body.classList.remove("hasplayer"); sync(); };
  try{ const sp = localStorage.getItem("sa_spd"); if(sp){ $("plSpd").value = sp; au.playbackRate = +sp; } }catch(e){}
  if("mediaSession" in navigator){ const ms = navigator.mediaSession; ms.setActionHandler("play", () => au.play()); ms.setActionHandler("pause", () => au.pause()); ms.setActionHandler("seekbackward", () => { au.currentTime = Math.max(0, au.currentTime - 15); }); ms.setActionHandler("seekforward", () => { au.currentTime += 30; }); ms.setActionHandler("nexttrack", () => { const i = PLY.list.findIndex((e) => e.u === (PLY.cur || {}).u); if(i >= 0 && PLY.list[i + 1]) playEp(PLY.list[i + 1], PLY.list); }); }
}
function playEp(ep, list){
  initPlayer(); const au = PLY.au;
  if(PLY.cur && PLY.cur.u === ep.u){ if(au.paused) au.play().catch(() => {}); else au.pause(); return; }
  PLY.cur = Object.assign({}, ep, { resume:posGet()[ep.u] || 0 }); PLY.list = list || [ep];
  au.src = ep.u; au.playbackRate = +$("plSpd").value; au.play().catch(() => {});
  $("plT").textContent = ep.t; $("plS").textContent = ep.show || ""; $("plArt").innerHTML = ep.img ? '<img src="' + esc(ep.img) + '" alt="" referrerpolicy="no-referrer">' : ic("headphones");
  PLY.bar.hidden = false; document.body.classList.add("hasplayer");
  if("mediaSession" in navigator){ try{ navigator.mediaSession.metadata = new MediaMetadata({ title:ep.t, artist:ep.show || "", artwork:ep.img ? [{ src:ep.img, sizes:"300x300" }] : [] }); }catch(e){} }
}

/* Keep the Faith pages hold the audio file behind a "download" page: find it, then play it in our player. */
async function playKtf(e, show){
  try{ const html = await getText(e.u, { ms:20000 }); const m = html.match(/https?:\/\/[^"'\s<>]+?\.mp3(?:\?[^"'\s<>]*)?/i); if(m){ playEp({ t:e.t, u:m[0].replace(/^http:/, "https:"), show:show || "Keep the Faith", img:"" }); return; } }catch(err){}
  toast("Opening on Keep the Faith…"); window.open(e.u, "_blank", "noopener");
}

/* ---------- Sharing one episode: a short link that opens a play card ---------- */
const EPK = ["t","u","s","i","k"], EPU = ["u","i"];
function shareEp(o){ share(o.t, o.t + (o.s ? " — " + o.s : "") + " (podcast episode)", "podcasts:e=" + pkd(o, EPK, EPU)); }
function drawSharedEp(arg){
  const root = $("p-podcasts"); delete root.dataset.show; const o = upk(arg.slice(2), EPK, EPU);
  if(!o || !edHttp(o.u)){ drawPodcasts(); return; }
  const pd = PODCASTS.find((x) => x[0].toLowerCase() === String(o.s || "").toLowerCase()); const play = () => { if(o.k){ playKtf({ t:o.t, u:o.u }, o.s); return; } playEp({ t:o.t, u:o.u.replace(/^http:/i, "https:"), show:o.s, img:o.i || "" }); };
  root.innerHTML = '<p><button class="ghost" id="seBack">' + ic("prev") + ' All podcasts</button></p><div class="card pod"><h2 style="margin-top:0">' + esc(o.t) + '</h2><p class="meta">' + esc(o.s || "Podcast episode") + '</p><p class="row"><button class="primary" id="sePlay">▶ Play this episode</button><button class="ghost" id="seShare">' + ic("share") + ' Share</button>' + (pd ? '<a class="ghost" href="#podcasts:' + esc(podSlug(pd)) + '">More from this show</a>' : "") + '</p><p class="meta">If it doesn’t start, <a href="' + esc(o.u) + '" target="_blank" rel="noopener">open the episode on its own page ↗</a>.</p></div>';
  $("seBack").onclick = () => go("podcasts"); $("sePlay").onclick = play; $("seShare").onclick = () => shareEp(o);
}
/* ---------- Podcast page: every episode of one show ---------- */
async function drawPodShow(i){
  const p = PODCASTS[i], root = $("p-podcasts"); root.dataset.show = i; const slug = podSlug(p);
  root.innerHTML = '<p><button class="ghost" id="psBack">' + ic("prev") + ' All podcasts</button></p><div class="card pod" id="psHead"></div><div class="field" style="margin-top:14px"><input class="f" id="psQ" placeholder="Search episodes" aria-label="Search episodes"></div><div id="psList"><div class="empty">Loading episodes…</div></div>';
  $("psBack").onclick = () => go("podcasts");
  let a = POD.art[podKey(p)]; if(!a && !podOwn(p)){ try{ a = await podLookup(p); }catch(e){} } a = a || {};
  if(root.dataset.show != i) return;
  const apple = a.apple || (p[5] && p[5].id ? "https://podcasts.apple.com/us/podcast/id" + p[5].id : "https://podcasts.apple.com/us/search?term=" + encodeURIComponent(p[4] || p[0]));
  $("psHead").innerHTML = '<div class="podart big">' + (podImg(p, a) ? '<img src="' + esc(podImg(p, a)) + '" alt="" referrerpolicy="no-referrer">' : ic("headphones")) + '</div><div class="podbody"><h1 style="margin:0 0 4px">' + esc(p[0]) + '</h1><div class="meta">' + esc(p[1]) + "</div><p>" + esc(p[2]) + '</p><div class="row">' + (podOwn(p) ? "" : '<a class="ghost" target="_blank" rel="noopener" href="' + esc(apple) + '">Apple Podcasts ↗</a><a class="ghost" target="_blank" rel="noopener" href="https://open.spotify.com/search/' + encodeURIComponent(p[4] || p[0]) + '">Spotify ↗</a>') + (p[3] ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(p[3]) + '">Website ↗</a>' : "") + '<button class="ghost" id="psShare">' + ic("share") + " Share</button></div></div>";
  $("psShare").onclick = () => share(p[0], p[0] + " — a Catholic podcast", "podcasts:" + slug);
  let list; try{ list = await podEpisodes(i); if(!list.length) throw new Error("none"); }catch(e){ if($("psList")) $("psList").innerHTML = '<div class="err">The episode list couldn’t be loaded right now. You can still open the show with the links above.</div>'; return; }
  const key = (e) => e.u; let n = 40;
  const draw = () => {
    const q = $("psQ").value.trim().toLowerCase(); const l = list.filter((e) => !q || fz(q, e.t + " " + e.s)); const grp = l.some((e) => e.g); let last = null;
    $("psList").innerHTML = '<p class="meta">' + l.length + " episode" + (l.length === 1 ? "" : "s") + "</p>" + l.slice(0, n).map((e) => { const h = grp && e.g !== last ? (last = e.g, '<h3 class="epgrp">' + esc(e.g) + "</h3>") : "";
      return h + '<div class="eprow" data-ep="' + esc(e.u) + '"><button class="epplay" data-epp="' + esc(e.u) + '" aria-label="Play">' + AD_PLAY + '</button><div class="epinfo"><b>' + esc(e.t) + '</b><small>' + [e.d ? fmtDate(e.d) : "", e.n ? Math.round(e.n / 60) + " min" : ""].filter(Boolean).join(" · ") + "</small>" + (e.s ? "<span>" + esc(e.s.slice(0, 160)) + (e.s.length > 160 ? "…" : "") + "</span>" : "") + '</div><button class="epshare" data-eps="' + esc(e.u) + '" aria-label="Share this episode" title="Share this episode">' + ic("share") + "</button></div>"; }).join("") +
      (l.length > n ? '<p><button class="ghost" id="psMore">Show more (' + (l.length - n) + ")</button></p>" : "");
    $("psList").querySelectorAll("[data-epp]").forEach((b) => b.onclick = async () => { const e = l.find((x) => x.u === b.dataset.epp); if(e.kf){ await playKtf(e, p[0]); return; } playEp({ t:e.t, u:e.u, show:p[0], img:podImg(p, a) }, l.map((x) => ({ t:x.t, u:x.u, show:p[0], img:podImg(p, a) }))); });
    $("psList").querySelectorAll("[data-eps]").forEach((b) => b.onclick = () => { const e = l.find((x) => x.u === b.dataset.eps); if(e) shareEp({ t:e.t, u:e.u, s:p[0], i:podImg(p, a), k:e.kf ? "1" : "" }); });
    const m = $("psMore"); if(m) m.onclick = () => { n += 60; draw(); };
    document.querySelectorAll("[data-ep]").forEach((r) => r.classList.toggle("on", !!PLY.cur && r.dataset.ep === PLY.cur.u));
    document.querySelectorAll("[data-epp]").forEach((b) => { const on = !!PLY.cur && b.dataset.epp === PLY.cur.u && PLY.au && !PLY.au.paused; b.innerHTML = on ? AD_PAUSE : AD_PLAY; });
  };
  $("psQ").oninput = () => { n = 40; draw(); }; draw();
}

/* ---------- Books (FishEaters Catholic Library) + reader ---------- */
const BK = { q:"", items:null, updated:"" };
const BK_URL = "https://www.fisheaters.com/catholiclibrary.html";
function loadBooks(){
  return memo("books", async () => {
    const sn = await snap("books"); if(sn && sn.items && sn.items.length > 20){ BK.updated = sn.updated || ""; return sn.items; }
    const html = await getText(BK_URL, { ms:25000 }); const items = parseLibrary(html, FE); if(items.length < 20) throw new Error("no items"); return items;
  }).then((items) => items.filter((b) => b.k !== "kf").concat(KTF_SHEEN.map((e) => ({ t:e[0], u:e[1], s:"Fulton Sheen audio: " + e[2].replace("Keep the Faith: ", ""), n:"From Keep the Faith", k:"kf" }))));
}
const bkKind = (k) => ({ kf:"Audio", pdf:"PDF", mp3:"Audio", html:"Page", epub:"eBook", mobi:"eBook", txt:"Text", doc:"Document", docx:"Document", zip:"Download" }[k] || (k || "File").toUpperCase());
function drawBooks(){
  const root = $("p-books");
  root.innerHTML = '<h1>Books</h1><p class="lead">The FishEaters Catholic Library: Bibles, catechisms, the Church Fathers, saints, devotions and more. Read them right here.</p><form class="field" id="bkForm"><input class="f" id="bkQ" value="' + esc(BK.q) + '" placeholder="Search titles and sections" aria-label="Search books"></form><div id="bkList"><div class="empty">Loading the library…</div></div>';
  $("bkQ").oninput = () => { BK.q = $("bkQ").value; fillBooks(); };
  $("bkForm").onsubmit = (e) => e.preventDefault();
  if(isMuted(FE)){ $("bkList").innerHTML = '<div class="note">FishEaters is hidden in the Catholic Hub. Unhide it there to see the library.</div>'; return; }
  loadBooks().then((items) => { BK.items = items; fillBooks(); }).catch(() => { $("bkList").innerHTML = '<div class="err">Couldn’t load the library list right now. <a href="' + BK_URL + '" target="_blank" rel="noopener">Open the FishEaters Catholic Library ↗</a></div>'; });
}
const bkLink = (b) => "books:r=" + pkd(b, ["t","u"], ["u"]);
const bkAuthor = (b) => { if(b.a) return b.a; if(b.k === "kf") return "Fulton J. Sheen"; const t = String(b.t || ""); let m = t.match(/\s(?:by|—|–)\s+([A-Z][^()]{3,50})$/) || t.match(/\(([A-Z][^()]{3,40})\)\s*$/); return m ? m[1].trim() : "Other authors"; };
const bkSurname = (n) => { const w = String(n).replace(/\b(St\.?|Saint|Bl\.?|Blessed|Fr\.?|Rev\.?|Pope|Archbishop|Bishop|Cardinal|Dr\.?|Jr\.?|Sr\.?)\b/gi, "").replace(/[.,]/g, "").trim().split(/\s+/); return (w[w.length - 1] || n).toLowerCase(); };
function fillBooks(){
  const box = $("bkList"); if(!box || !BK.items) return; const q = BK.q.trim().toLowerCase();
  const list = BK.items.filter((b) => !q || fz(q, b.t + " " + b.s + " " + (b.n || "") + " " + bkAuthor(b)));
  const row = (b) => { const i = BK.items.indexOf(b), u = esc(edHttp(b.u));
    const main = b.k === "pdf" ? '<a class="primary" href="#' + bkLink(b) + '">Read</a>' : b.k === "mp3" || b.k === "kf" ? '<button class="primary" data-mp3="' + i + '">▶ Play</button>' : '<a class="primary" target="_blank" rel="noopener" href="' + u + '">Open ' + ic("external") + "</a>";
    return '<div class="item" style="cursor:default">' + ic(b.k === "mp3" || b.k === "kf" ? "headphones" : "docs") + "<span><b>" + esc(b.t) + "</b>" + (b.n ? "<small>" + esc(b.n) + "</small>" : "") + "<small>" + bkKind(b.k) + '</small></span><span class="go row">' + main + (b.k === "pdf" ? '<a class="ghost" target="_blank" rel="noopener" href="' + u + '" aria-label="Open the original file">↗</a>' : "") + "</span></div>"; };
  const fe = list.filter((b) => b.k !== "kf"), others = list.filter((b) => b.k === "kf");
  let html = '<p class="meta">' + list.length + " of " + BK.items.length + " items.</p>";
  if(fe.length){ const sec = new Map(); fe.forEach((b) => { if(!sec.has(b.s)) sec.set(b.s, []); sec.get(b.s).push(b); });
    html += "<details" + (q ? " open" : "") + ' class="card bkgrp"><summary><b>FishEaters Library</b> <span class="meta">(' + fe.length + ' · from <a href="https://www.fisheaters.com/catholiclibrary.html" target="_blank" rel="noopener">fisheaters.com</a>)</span></summary>' + [...sec].map(([s, arr]) => "<details" + (q ? " open" : "") + ' class="bksub"><summary><b>' + esc(s) + '</b> <span class="meta">(' + arr.length + ')</span></summary><div class="list">' + arr.map(row).join("") + "</div></details>").join("") + "</details>"; }
  const au = new Map(); others.forEach((b) => { const a = bkAuthor(b); if(!au.has(a)) au.set(a, []); au.get(a).push(b); });
  html += [...au].sort((x, y) => bkSurname(x[0]).localeCompare(bkSurname(y[0]))).map(([a, arr]) => "<details" + (q ? " open" : "") + ' class="card bkgrp"><summary><b>' + esc(a) + '</b> <span class="meta">(' + arr.length + ')</span></summary><div class="list">' + arr.sort((x, y) => String(x.t).localeCompare(String(y.t), undefined, { numeric:true })).map(row).join("") + "</div></details>").join("");
  box.innerHTML = html || '<div class="empty">Nothing matches “' + esc(BK.q) + "”.</div>";
  box.querySelectorAll("[data-mp3]").forEach((b) => b.onclick = () => { const it = BK.items[+b.dataset.mp3]; if(it.k === "kf") playKtf({ t:it.t, u:it.u }, "Fulton Sheen"); else playEp({ t:it.t, u:it.u, show:it.s, img:"" }); });
}
inits.books = (force, id, arg) => { if(arg && arg.indexOf("r=") === 0){ const o = upk(arg.slice(2), ["t","u"], ["u"]); if(o && edHttp(o.u)){ drawReader(o); return; } } if(!$("p-books").innerHTML || force !== true || $("p-books").dataset.rd) drawBooks(); };

let PDFJS = null;
function loadPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib); if(PDFJS) return PDFJS;
  PDFJS = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    s.onload = () => { try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob(['importScripts("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js");'], { type:"text/javascript" })); ok(window.pdfjsLib); }catch(e){ PDFJS = null; no(e); } };
    s.onerror = () => { PDFJS = null; no(new Error("pdfjs")); }; document.head.appendChild(s); });
  return PDFJS;
}
const RD = { pdf:null, tok:0 };
/* Turns one PDF page into readable paragraphs (lines joined, hyphenated words repaired, headings spotted). */
async function pdfPageText(pg){
  const tc = await pg.getTextContent(); const its = tc.items.filter((i) => typeof i.str === "string" && i.transform);
  const lines = []; let cur = null;
  its.forEach((i) => { const y = i.transform[5], x = i.transform[4], h = Math.abs(i.height) || Math.abs(i.transform[3]) || 10; if(!i.str.trim() && !cur) return;
    if(cur && Math.abs(y - cur.y) <= h * .5){ const gap = x - cur.endX; cur.s += (gap > h * .2 && !/\s$/.test(cur.s) && !/^\s/.test(i.str) ? " " : "") + i.str; cur.endX = x + (i.width || 0); cur.h = Math.max(cur.h, h); }
    else { if(cur) lines.push(cur); cur = { s:i.str, y, x0:x, endX:x + (i.width || 0), h }; } });
  if(cur) lines.push(cur); lines.forEach((l) => { l.s = l.s.replace(/\s+/g, " ").trim(); }); const L = lines.filter((l) => l.s);
  if(!L.length) return { blocks:[], chars:0 };
  const med = (a) => { const b = a.slice().sort((p, q) => p - q); return b[Math.floor(b.length / 2)] || 0; };
  const bodyH = med(L.map((l) => l.h)), gaps = []; for(let k = 1; k < L.length; k++){ const g = L[k - 1].y - L[k].y; if(g > 0) gaps.push(g); } const mg = gaps.slice().sort((a, b) => a - b)[Math.floor(gaps.length * .3)] || bodyH * 1.3;
  const minX = Math.min.apply(null, L.map((l) => l.x0)), maxEnd = med(L.map((l) => l.endX).sort((a, b) => b - a).slice(0, Math.max(3, Math.ceil(L.length / 3))));
  const blocks = []; let para = null;
  L.forEach((ln, k) => { const prev = L[k - 1], gap = prev ? prev.y - ln.y : 0, head = ln.h > bodyH * 1.18 && ln.s.length < 100;
    const np = !para || head || para.h || gap > mg * 1.5 || gap < 0 || (prev && prev.endX < maxEnd * .72 && /[.!?:”"’)]$/.test(prev.s)) || (prev && ln.x0 > minX + bodyH * 1.2 && /[.!?”"]$/.test(prev.s));
    if(np){ para = { h:head, s:ln.s }; blocks.push(para); } else if(/[a-z]-$/.test(para.s) && /^[a-z]/.test(ln.s)) para.s = para.s.slice(0, -1) + ln.s; else para.s += " " + ln.s; });
  const out = blocks.filter((b) => !(/^\d{1,4}$/.test(b.s.trim()))); return { blocks:out, chars:out.reduce((n, b) => n + b.s.length, 0) };
}
async function drawReader(bk){
  const root = $("p-books"); root.dataset.rd = "1"; const tok = ++RD.tok; const url = edHttp(bk.u); const sk = "sa_rd_" + url.slice(-60);
  let st = {}; try{ st = JSON.parse(localStorage.getItem(sk) || "{}"); }catch(e){} const pref = (() => { try{ return JSON.parse(localStorage.getItem("sa_rdpref") || "{}"); }catch(e){ return {}; } })();
  let zoom = pref.zoom || 1, mode = pref.mode || "paper", view = pref.view || "text", page = st.page || 1, N = 0;
  root.innerHTML = '<div class="rdbar"><button class="ghost" id="rdBack">' + ic("prev") + ' Books</button><b class="rdtitle">' + esc(bk.t) + '</b><span class="rdtools"><button class="ghost" id="rdPrev" aria-label="Previous page">‹</button><input id="rdPg" class="f" inputmode="numeric" aria-label="Page number" value="' + page + '"><span id="rdOf" class="meta"></span><button class="ghost" id="rdNext" aria-label="Next page">›</button>' +
    '<button class="ghost" id="rdZm" aria-label="Zoom out">−</button><span id="rdZ" class="meta"></span><button class="ghost" id="rdZp" aria-label="Zoom in">+</button><button class="ghost" id="rdView" title="Switch between readable text and the original page images">Text</button><button class="ghost" id="rdMode">Paper</button><a class="ghost" target="_blank" rel="noopener" href="' + esc(url) + '" aria-label="Open the original file">↗</a><button class="ghost" id="rdShare" aria-label="Share">' + ic("share") + '</button></span></div><div id="rdBox" class="rdbox rd-' + mode + '"><div id="rdStatus" class="empty">Opening the book…</div><div id="rdPages"></div></div>';
  $("rdBack").onclick = () => { delete root.dataset.rd; history.back && location.hash.indexOf("books:r=") >= 0 ? go("books") : go("books"); };
  $("rdShare").onclick = () => share(bk.t, bk.t + " — Catholic Library", bkLink(bk));
  const failed = () => { if($("rdStatus")) $("rdStatus").innerHTML = '<div class="err">This book couldn’t be opened here (it may be very large, or the site blocked the download). <a href="' + esc(url) + '" target="_blank" rel="noopener">Open the original ↗</a></div>'; };
  let lib; try{ lib = await loadPdfJs(); }catch(e){ failed(); return; } if(tok !== RD.tok) return;
  let pdf = null; const cands = proxyList().map((p) => p.f(url)).concat([url]);
  for(const c of cands){ try{ const task = lib.getDocument({ url:c, rangeChunkSize:262144 }); task.onProgress = (pr) => { if($("rdStatus") && pr.total) $("rdStatus").textContent = "Opening the book… " + Math.min(99, Math.round(pr.loaded / pr.total * 100)) + "%"; }; pdf = await task.promise; break; }catch(e){ if(tok !== RD.tok) return; } }
  if(!pdf){ failed(); return; } if(tok !== RD.tok) return;
  RD.pdf = pdf; N = pdf.numPages; $("rdOf").textContent = "/ " + N; $("rdStatus").remove();
  const box = $("rdBox"), pages = $("rdPages"); let base = null; const vis = new Set(); const rendered = new Map();
  const first = await pdf.getPage(1); base = first.getViewport({ scale:1 }); if(tok !== RD.tok) return;
  const scaleFor = () => Math.max(.3, (Math.min(box.clientWidth, 1100) - 8) / base.width * zoom);
  const io = new IntersectionObserver((es) => { es.forEach((en) => { const n = +en.target.dataset.n; if(en.isIntersecting){ vis.add(n); renderPg(n); } else { vis.delete(n); const c = en.target.firstChild; if(c && view !== "text" && Math.abs(n - page) > 6){ en.target.innerHTML = ""; rendered.delete(n); } } }); }, { rootMargin:"900px 0px" });
  async function renderPg(n){
    const el = pages.children[n - 1]; if(!el) return;
    if(view === "text"){ if(rendered.get(n) === "t") return; rendered.set(n, "t");
      try{ const pg = n === 1 ? first : await pdf.getPage(n); if(tok !== RD.tok) return; const tx = await pdfPageText(pg); if(tok !== RD.tok) return;
        if(tx.chars < 25){ const vp0 = pg.getViewport({ scale:1 }), sc = Math.max(.3, Math.min(el.clientWidth || 700, 900) / vp0.width), vp = pg.getViewport({ scale:sc }), cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height; cv.style.maxWidth = "100%"; await pg.render({ canvasContext:cv.getContext("2d"), viewport:vp }).promise; el.innerHTML = '<div class="pgno">Page ' + n + ' — a picture page (no text in the file)</div>'; el.appendChild(cv); el.style.minHeight = "0"; return; }
        el.innerHTML = '<div class="pgno">Page ' + n + "</div>" + tx.blocks.map((b) => b.h ? "<h3>" + esc(b.s) + "</h3>" : "<p>" + esc(b.s) + "</p>").join(""); el.style.minHeight = "0";
      }catch(e){ rendered.delete(n); console.warn("[books] text of page " + n + " failed: " + e.message); }
      return; }
    if(rendered.get(n) === scaleFor()) return; rendered.set(n, scaleFor());
    try{ const pg = n === 1 ? first : await pdf.getPage(n); if(tok !== RD.tok) return; const sc = scaleFor(), vp = pg.getViewport({ scale:sc }), dpr = Math.min(2, window.devicePixelRatio || 1);
      const cv = document.createElement("canvas"); cv.width = Math.floor(vp.width * dpr); cv.height = Math.floor(vp.height * dpr); cv.style.width = Math.floor(vp.width) + "px"; cv.style.height = Math.floor(vp.height) + "px";
      await pg.render({ canvasContext:cv.getContext("2d"), viewport:vp, transform:dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise; if(tok !== RD.tok) return;
      el.style.width = cv.style.width; el.style.height = cv.style.height; el.innerHTML = ""; el.appendChild(cv);
    }catch(e){ rendered.delete(n); }
  }
  const build = () => { io.disconnect(); pages.innerHTML = ""; rendered.clear(); vis.clear(); const sc = scaleFor(), w = Math.floor(base.width * sc), h = Math.floor(base.height * sc);
    pages.className = view === "text" ? "rdtext" : ""; pages.style.fontSize = view === "text" ? Math.round(18 * zoom) + "px" : "";
    if(view === "text"){ for(let n = 1; n <= N; n++){ const d = document.createElement("div"); d.className = "rdpg tx"; d.dataset.n = n; d.innerHTML = '<div class="pgno">Page ' + n + "</div>"; pages.appendChild(d); io.observe(d); } $("rdZ").textContent = Math.round(zoom * 100) + "%"; return; }
    for(let n = 1; n <= N; n++){ const d = document.createElement("div"); d.className = "rdpg"; d.dataset.n = n; d.style.width = w + "px"; d.style.height = h + "px"; d.innerHTML = '<span class="meta">' + n + "</span>"; pages.appendChild(d); io.observe(d); }
    $("rdZ").textContent = Math.round(zoom * 100) + "%"; };
  const savePref = () => { try{ localStorage.setItem("sa_rdpref", JSON.stringify({ zoom, mode, view })); }catch(e){} };
  const jump = (n, smooth) => { n = Math.max(1, Math.min(N, n | 0 || 1)); page = n; $("rdPg").value = n; const el = pages.children[n - 1]; if(el) window.scrollTo({ top:el.getBoundingClientRect().top + window.scrollY - 70, behavior:smooth ? "smooth" : "auto" }); };
  build(); jump(Math.min(page, N));
  let tm = 0; const onScroll = () => { clearTimeout(tm); tm = setTimeout(() => { if(tok !== RD.tok || !$("rdPages")) { window.removeEventListener("scroll", onScroll); return; } let best = null; vis.forEach((n) => { const r = pages.children[n - 1].getBoundingClientRect(); if(r.bottom > 140 && (best === null || n < best)) best = n; }); if(best){ page = best; $("rdPg").value = best; try{ localStorage.setItem(sk, JSON.stringify({ page:best, t:Date.now() })); }catch(e){} } }, 150); };
  window.addEventListener("scroll", onScroll, { passive:true });
  $("rdPg").onchange = () => jump(+$("rdPg").value, false); $("rdPrev").onclick = () => jump(page - 1, true); $("rdNext").onclick = () => jump(page + 1, true);
  const relayout = () => { const cur = page; build(); jump(cur); savePref(); };
  $("rdZp").onclick = () => { zoom = Math.min(3, +(zoom + .15).toFixed(2)); relayout(); }; $("rdZm").onclick = () => { zoom = Math.max(.5, +(zoom - .15).toFixed(2)); relayout(); };
  const viewLbl = () => { $("rdView").textContent = view === "text" ? "Page images" : "Read as text"; }; viewLbl();
  $("rdView").onclick = () => { view = view === "text" ? "pages" : "text"; viewLbl(); relayout(); };
  const MODES = ["paper", "sepia", "night"], cap2 = { paper:"Paper", sepia:"Sepia", night:"Night" }; $("rdMode").textContent = cap2[mode];
  $("rdMode").onclick = () => { mode = MODES[(MODES.indexOf(mode) + 1) % 3]; box.className = "rdbox rd-" + mode; $("rdMode").textContent = cap2[mode]; savePref(); };
  let rt = 0; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if(tok === RD.tok && $("rdPages")) relayout(); }, 300); });
}

/* ---------- Catechism: table of contents, topic search, and Canon Law ---------- */
let CCC_TOC = null;
function loadCccToc(){
  return memo("ccctoc", async () => {
    const html = await getText(VAT + "_INDEX.HTM", { ms:20000 }); const doc = new DOMParser().parseFromString(html, "text/html"); const out = [], seen = new Set();
    doc.querySelectorAll("a[href]").forEach((a) => { const m = (a.getAttribute("href") || "").match(/(__P[0-9A-Z]+\.HTM)/i); if(!m) return; const t = a.textContent.replace(/\s+/g, " ").trim(); if(!t || t.length > 170) return;
      const h = m[1].toUpperCase(); const k = h + "|" + t; if(seen.has(k)) return; seen.add(k); let d = 0, e = a; while((e = e.parentElement)) if(/^(UL|OL|DL|BLOCKQUOTE)$/.test(e.tagName)) d++; out.push({ h, title:t, d:Math.min(d, 5) }); });
    if(out.length < 10) throw new Error("no toc"); CCC_TOC = out; return out; });
}
function tocSearch(q){
  if(!CCC_TOC){ loadCccToc().then(() => { const r = $("siteRes"); if(r && r.innerHTML && r.dataset.q === q) runSiteSearch(q); }).catch(() => {}); const r = $("siteRes"); if(r) r.dataset.q = q; return []; }
  return CCC_TOC.map((t) => ({ t, s:fzScore(q, t.title) })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s).map((o) => ({ id:o.t.h, title:o.t.title, sub:"Catechism of the Catholic Church · section" }));
}
function paintToc(out, items, onPick, empty){
  out.innerHTML = items.length ? '<div class="list toc">' + items.map((t, i) => '<button class="item" data-t="' + i + '" style="padding-left:' + (12 + (t.d || 0) * 14) + 'px"><span><b>' + esc(t.title) + (t.sub ? "</b><small>" + esc(t.sub) : "</b>") + '</small></span><span class="go">Read ' + ic("next") + "</span></button>").join("") + "</div>" : '<div class="empty">' + (empty || "Nothing matches.") + "</div>";
  out.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => onPick(items[+b.dataset.t]));
}
function bindCccSearch(opt){
  const out = $("cccOut"); const go1 = async () => {
    const q = $("cccWord").value.trim(); if(!q) return; out.innerHTML = '<div class="empty">Searching the table of contents…</div>';
    try{ const toc = await loadCccToc(); const hits = toc.map((t) => ({ t, s:fzScore(q, t.title) })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s).slice(0, 60).map((o) => o.t);
      out.innerHTML = '<p class="meta">Sections of the Catechism matching “' + esc(q) + '”:</p><div id="tocRes"></div><p><button class="ghost" id="cccWeb">Also search the web for “' + esc(q) + '” ↗</button></p>';
      paintToc($("tocRes"), hits, (t) => openCccPage(t.h, t.title, q), "No section title matches. Try a simpler word, or open the Contents.");
      $("cccWeb").onclick = () => siteSearchWeb("vatican.va/content/catechism/en", q);
    }catch(e){ out.innerHTML = '<div class="err">The table of contents couldn’t be loaded right now.</div>'; }
  };
  $("cccWordGo").onclick = go1; $("cccWord").addEventListener("keydown", (e) => { if(e.key === "Enter") go1(); });
  $("cccTocBtn").onclick = async () => {
    out.innerHTML = '<div class="empty">Loading the table of contents…</div>';
    try{ const toc = await loadCccToc(); out.innerHTML = '<div class="field"><input class="f" id="tocF" placeholder="Filter the contents" aria-label="Filter the contents"></div><div id="tocList"></div>';
      const draw = () => { const q = $("tocF").value.trim(); paintToc($("tocList"), q ? toc.filter((t) => fz(q, t.title)) : toc, (t) => openCccPage(t.h, t.title, q)); }; $("tocF").oninput = draw; draw();
    }catch(e){ out.innerHTML = '<div class="err">The table of contents couldn’t be loaded right now. <a href="' + VAT + '_INDEX.HTM" target="_blank" rel="noopener">Open it on the Vatican site ↗</a></div>'; }
  };
  if(opt && opt.tocPage){ openCccPage(opt.tocPage, "", ""); }
}
async function openCccPage(h, title, q){
  const out = $("cccOut"); if(!out) return; out.innerHTML = '<div class="empty">Loading…</div>';
  try{
    const order = await vatOrder(); const i = order.indexOf(h); const html = await vatPage(h); const lines = vatText(html).split("\n").map((x) => x.trim()).filter(Boolean);
    const first = lines.find((x) => x.length < 140) || ""; title = title || (CCC_TOC && (CCC_TOC.find((t) => t.h === h) || {}).title) || first;
    out.innerHTML = '<div class="reader"><div class="meta">Catechism of the Catholic Church</div><h2>' + esc(title) + '</h2><div class="field"><input class="f" id="pgQ" placeholder="Find a word on this page" value="' + esc(q || "") + '" aria-label="Find on this page"></div><div id="pgBody"></div>' +
      '<p class="row"><button class="ghost" id="pgPrev"' + (i <= 0 ? " disabled" : "") + ">" + ic("prev") + ' Previous section</button><button class="ghost" id="pgNext"' + (i < 0 || i >= order.length - 1 ? " disabled" : "") + ">Next section " + ic("next") + '</button><button class="ghost" id="pgShare">' + ic("share") + ' Share</button><button class="ghost" id="pgToc">Contents</button></p></div>';
    const paint = () => { const w = $("pgQ").value.trim(); $("pgBody").innerHTML = lines.map((l) => "<p>" + (w ? hilite(l, w) : esc(l)) + "</p>").join(""); const m = $("pgBody").querySelector("mark"); if(m && w) m.scrollIntoView({ block:"center" }); };
    paint(); $("pgQ").oninput = paint;
    $("pgPrev").onclick = () => openCccPage(order[i - 1], "", ""); $("pgNext").onclick = () => openCccPage(order[i + 1], "", ""); $("pgToc").onclick = () => $("cccTocBtn").click();
    $("pgShare").onclick = () => share(title, title + " — Catechism of the Catholic Church", "catechism:toc:" + h);
    if(!q) window.scrollTo(0, $("cccOut").getBoundingClientRect().top + window.scrollY - 80);
  }catch(e){ out.innerHTML = '<div class="err">Couldn’t load that section right now. <a href="' + VAT + h + '" target="_blank" rel="noopener">Open it on the Vatican site ↗</a></div>'; }
}

const CAN = "https://www.vatican.va/archive/cod-iuris-canonici/";
function loadCanonToc(){
  return memo("canontoc", async () => {
    const url = CAN + "cic_index_en.html"; const html = await getText(url, { ms:20000 }); const doc = new DOMParser().parseFromString(html, "text/html"); const out = [], seen = new Set();
    doc.querySelectorAll("a[href]").forEach((a) => { const hr = a.getAttribute("href") || ""; if(!/cic_[a-z0-9\-_]*en\.html/i.test(hr)) return; let u; try{ u = new URL(hr, url).href; }catch(e){ return; } const t = a.textContent.replace(/\s+/g, " ").trim(); if(!t || t.length > 170 || seen.has(u + t)) return; seen.add(u + t);
      const r = u.match(/cann(\d+)-(\d+)/); out.push({ u, title:t, a:r ? +r[1] : 0, b:r ? +r[2] : 0, d:/^(book|liber)/i.test(t) ? 0 : /^title/i.test(t) ? 1 : 2 }); });
    if(out.length < 5) throw new Error("no toc"); return out; });
}
async function drawCanon(opt){
  const box = $("canonBox"); if(!box) return;
  box.innerHTML = '<div class="field"><input class="f" id="cnNum" inputmode="numeric" style="max-width:170px" placeholder="Canon number" aria-label="Canon number"><button class="ghost" id="cnGo">Go to canon</button></div><div class="field"><input class="f" id="cnQ" placeholder="Search by topic (e.g. marriage, baptism)" aria-label="Search canon law by topic"></div><div id="cnOut"><div class="empty">Loading the table of contents…</div></div>';
  let toc; try{ toc = await loadCanonToc(); }catch(e){ $("cnOut").innerHTML = '<div class="err">The Code of Canon Law couldn’t be loaded right now. <a href="' + CAN + 'cic_index_en.html" target="_blank" rel="noopener">Open it on the Vatican site ↗</a></div>'; return; }
  const list = () => { const q = $("cnQ").value.trim(); paintToc($("cnOut"), (q ? toc.filter((t) => fz(q, t.title)) : toc), (t) => openCanonPage(t.u, t.title, 0)); };
  $("cnQ").oninput = list; list();
  const gon = (n) => { n = +n; const t = toc.find((x) => x.a && n >= x.a && n <= x.b); if(!t){ toast("Canon " + n + " wasn’t found"); return; } openCanonPage(t.u, t.title, n); };
  $("cnGo").onclick = () => gon($("cnNum").value); $("cnNum").addEventListener("keydown", (e) => { if(e.key === "Enter") gon($("cnNum").value); });
  if(opt && opt.canon && /^\d+$/.test(opt.canon)) gon(opt.canon);
}
async function openCanonPage(url, title, can){
  const out = $("cnOut"); if(!out) return; out.innerHTML = '<div class="empty">Loading…</div>';
  try{ const html = await getText(url, { ms:25000 }); const body = clean(mainOf(html, ["body"]), url); if(body.replace(/<[^>]+>/g, "").trim().length < 200) throw new Error("short");
    out.innerHTML = '<div class="reader"><div class="meta">Code of Canon Law</div><h2>' + esc(title) + '</h2><div class="field"><input class="f" id="cnFind" placeholder="Find a word on this page" aria-label="Find on this page"></div><div id="cnBody">' + body + '</div><p class="row"><button class="ghost" id="cnBack">' + ic("prev") + ' Contents</button><a class="ghost" target="_blank" rel="noopener" href="' + esc(url) + '">Original ↗</a><button class="ghost" id="cnShare">' + ic("share") + " Share</button></p></div>";
    $("cnBack").onclick = () => drawCanon({}); $("cnShare").onclick = () => share(title, title + " — Code of Canon Law", can ? "catechism:canon:" + can : "catechism:canon");
    const body0 = $("cnBody").innerHTML; $("cnFind").oninput = () => { const w = $("cnFind").value.trim(); $("cnBody").innerHTML = body0; if(!w) return; const re = new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"); const walker = document.createTreeWalker($("cnBody"), NodeFilter.SHOW_TEXT); const nodes = []; let n; while((n = walker.nextNode())) nodes.push(n);
      nodes.forEach((t) => { if(re.test(t.nodeValue)){ re.lastIndex = 0; const sp = document.createElement("span"); sp.innerHTML = esc(t.nodeValue).replace(re, "<mark>$1</mark>"); t.replaceWith(sp); } }); const m = $("cnBody").querySelector("mark"); if(m) m.scrollIntoView({ block:"center" }); };
    if(can){ const re = new RegExp("^\\s*Can\\.?\\s*" + can + "\\b"); const el = [...$("cnBody").querySelectorAll("p,div,li")].find((e) => re.test(e.textContent)); if(el){ el.classList.add("hl"); el.scrollIntoView({ block:"center" }); } else window.scrollTo(0, out.getBoundingClientRect().top + window.scrollY - 80); }
    else window.scrollTo(0, out.getBoundingClientRect().top + window.scrollY - 80);
  }catch(e){ out.innerHTML = '<div class="err">Couldn’t load that part of the Code right now. <a href="' + esc(url) + '" target="_blank" rel="noopener">Open it on the Vatican site ↗</a></div>'; }
}

/* ---------- Eucharistic Miracles of the World (miracolieucaristici.org) ---------- */
const MIR = { q:"", data:null, tab:"list", errors:[], source:"", updated:"" };
const MIR_URL = "https://www.miracolieucaristici.org/en/Liste/list.html";
const mErr = (stage, kind, msg) => { console.warn("[miracles] " + stage + " · " + kind + " · " + msg); if(!MIR.errors.some((e) => e.stage === stage && e.msg === msg)) MIR.errors.push({ stage, kind, msg }); };
const dateLabel = (iso) => { try{ return new Date(iso).toLocaleDateString(undefined, { year:"numeric", month:"long", day:"numeric" }); }catch(e){ return ""; } };
/* Reads a file the GitHub Action saved in data/. Every way it can fail is told apart and logged. */
async function mirLocal(file, stage, ok){
  let r; try{ r = await fetch("data/" + file, { cache:"no-cache" }); }catch(e){ mErr(stage, "network", "could not request data/" + file + " (" + e.message + ")"); return null; }
  if(!r.ok){ mErr(stage, "http", "data/" + file + " answered HTTP " + r.status + (r.status === 404 ? " — the GitHub Action has not published it yet (Actions → Refresh data → Run workflow)" : "")); return null; }
  let j; try{ j = await r.json(); }catch(e){ mErr(stage, "invalid-json", "data/" + file + " is not valid JSON"); return null; }
  if(!ok(j)){ mErr(stage, "invalid-data", "data/" + file + " has too little in it to use"); return null; }
  return j;
}
async function liveMiracles(){
  let html; try{ html = await getText(MIR_URL, { ms:25000 }); }catch(e){ const m = String((e && e.message) || e); mErr("live list", /time/i.test(m) ? "timeout" : "network/CORS/proxy", m + " (miracolieucaristici.org can’t always be reached from a browser)"); throw e; }
  let d; try{ d = parseMiracles(html, MIR_URL); }catch(e){ mErr("live list", "parser", e.message); throw e; }
  if(d.items.length < 20){ mErr("live list", "parser", "page read, but only " + d.items.length + " miracles found — the site’s layout may have changed"); throw new Error("parser"); }
  return d;
}
/* Order: the saved list from the site's own data/ folder → the copy this browser kept → the live website (only as a fallback). */
async function loadMiracles(refresh){
  if(MIR.data && !refresh) return MIR.data;
  if(refresh){ const d = await liveMiracles(); d.updated = new Date().toISOString(); MIR.data = d; MIR.source = "live"; MIR.updated = d.updated; try{ localStorage.setItem("sa_mir2", JSON.stringify({ t:Date.now(), d })); }catch(_){} return d; }
  MIR.errors = [];
  const snap = await mirLocal("miracles.json", "snapshot", (j) => j && Array.isArray(j.items) && j.items.length >= 20);
  if(snap){ MIR.data = { items:snap.items, panels:snap.panels || [] }; MIR.source = "snapshot"; MIR.updated = snap.updated || ""; return MIR.data; }
  try{ const c = JSON.parse(localStorage.getItem("sa_mir2") || "null"); if(c && c.d && c.d.items && c.d.items.length >= 20){ MIR.data = c.d; MIR.source = "cache"; MIR.updated = new Date(c.t).toISOString(); return MIR.data; } }catch(_){}
  const d = await liveMiracles(); MIR.data = d; MIR.source = "live"; MIR.updated = new Date().toISOString(); try{ localStorage.setItem("sa_mir2", JSON.stringify({ t:Date.now(), d })); }catch(_){} return d;
}
const mirTech = () => MIR.errors.length ? '<details class="meta"><summary>Technical details</summary><ul>' + MIR.errors.map((e) => "<li><b>" + esc(e.stage) + " · " + esc(e.kind) + ":</b> " + esc(e.msg) + "</li>").join("") + "</ul></details>" : "";
function mirStatus(){
  const el = $("miStat"); if(!el) return; const when = MIR.updated ? dateLabel(MIR.updated) : "";
  const txt = MIR.source === "snapshot" ? "Saved list" + (when ? ", last updated " + esc(when) : "") : MIR.source === "cache" ? "Copy kept in this browser" + (when ? " (" + esc(when) + ")" : "") + " — the saved list couldn’t be read" : MIR.source === "live" ? "Read live from miracolieucaristici.org just now" : "";
  el.innerHTML = '<p class="meta">' + txt + ' · <button class="linkbtn" id="miRef">Refresh from the website</button> <span id="miRefMsg"></span></p>' + mirTech();
  const b = $("miRef"); if(b) b.onclick = async () => { b.disabled = true; $("miRefMsg").textContent = "Checking…"; try{ await loadMiracles(true); fillMiracles(); mirStatus(); toast("List refreshed"); }catch(e){ b.disabled = false; $("miRefMsg").textContent = "The website couldn’t be read from here; the saved list is still shown."; const t = $("miStat") && $("miStat").querySelector("details"); if(t) t.remove(); $("miStat").insertAdjacentHTML("beforeend", mirTech()); } };
}
function drawMiracles(arg){
  const root = $("p-miracles"); delete root.dataset.rd;
  root.innerHTML = '<h1>Eucharistic Miracles</h1><p class="lead">Eucharistic miracles recognized by the Church, from the international exhibition created by Saint Carlo Acutis. Texts and photos belong to <a href="https://www.miracolieucaristici.org" target="_blank" rel="noopener">miracolieucaristici.org</a>.</p><div class="chips"><button class="chip" data-t="list" aria-pressed="' + (MIR.tab === "list") + '">The miracles</button><button class="chip" data-t="museum" aria-pressed="' + (MIR.tab === "museum") + '">Virtual museum</button><button class="chip" data-t="posters" aria-pressed="' + (MIR.tab === "posters") + '">Posters</button></div><div id="miBox"></div>';
  root.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { MIR.tab = b.dataset.t; drawMiracles(); });
  const box = $("miBox");
  if(MIR.tab === "posters"){ drawPosters(box); return; }
  if(MIR.tab === "museum"){
    box.innerHTML = '<div class="card"><h3>The virtual museum</h3><p>Walk through the exhibition online: the panels and the stories of the Eucharistic miracles, one place at a time.</p><div class="row"><a class="primary" target="_blank" rel="noopener" href="' + MIR_URL + '">' + ic("external") + ' Visit the museum</a><button class="ghost" id="miShow">Show it here</button></div><div id="miFrame"></div></div><div id="miPanels"></div>';
    $("miShow").onclick = () => { const f = $("miFrame"); if(f.innerHTML){ f.innerHTML = ""; $("miShow").textContent = "Show it here"; return; } $("miShow").textContent = "Hide it"; f.innerHTML = '<div class="mifit"><iframe src="' + MIR_URL + '" title="Eucharistic Miracles virtual museum" referrerpolicy="no-referrer"></iframe></div><p class="meta">If this stays blank, the museum doesn’t allow being shown inside other sites. Use “Visit the museum”.</p>'; setTimeout(() => f.scrollIntoView({ behavior:"smooth", block:"start" }), 50); };
    loadMiracles().then((d) => { if(d.panels && d.panels.length && $("miPanels")) $("miPanels").innerHTML = '<h2>Exhibition panels</h2><div class="list">' + d.panels.map((p) => '<a class="item" target="_blank" rel="noopener" href="' + esc(edHttp(p.u)) + '"><span><b>' + esc(p.t) + '</b></span><span class="go">Open ' + ic("external") + "</span></a>").join("") + "</div>"; }).catch(() => {});
    return;
  }
  if(arg && arg.indexOf("r=") === 0){ const o = upk(arg.slice(2), ["t","u","s"], ["u"]); if(o && edHttp(o.u)){ openMiracle(o); return; } }
  box.innerHTML = '<div class="field"><input class="f" id="miQ" type="search" placeholder="Search by place, country or year" aria-label="Search miracles" value="' + esc(MIR.q) + '"></div><div id="miStat"></div><div id="miList"><div class="empty">Loading the miracles…</div></div>';
  $("miQ").oninput = () => { MIR.q = $("miQ").value; fillMiracles(); };
  loadMiracles().then(() => { mirStatus(); fillMiracles(); }).catch(() => { $("miList").innerHTML = '<div class="err">Couldn’t load the list right now: the saved list isn’t published yet and the website can’t be read from here. <a href="' + MIR_URL + '" target="_blank" rel="noopener">Open it on miracolieucaristici.org ↗</a></div>' + mirTech() + '<p class="meta"><button class="linkbtn" id="miRetry">Try again</button></p>'; const r = $("miRetry"); if(r) r.onclick = () => drawMiracles(); });
}
function fillMiracles(){
  const box = $("miList"); if(!box || !MIR.data) return; const q = MIR.q.trim(); const list = MIR.data.items.filter((m) => !q || fz(q, m.t + " " + m.s + " " + (m.y || "") + " " + (m.c || ""))); const groups = new Map(); list.forEach((m) => { if(!groups.has(m.s)) groups.set(m.s, []); groups.get(m.s).push(m); });
  box.innerHTML = '<p class="meta">' + list.length + " miracle" + (list.length === 1 ? "" : "s") + ".</p>" + ([...groups].map(([s, arr]) => "<details" + (q || groups.size === 1 ? " open" : "") + ' class="card bkgrp"><summary><b>' + esc(s) + '</b> <span class="meta">(' + arr.length + ')</span></summary><div class="list">' + arr.map((m) => '<a class="item" href="#miracles:r=' + b64e({ u:m.u, t:m.t + " (" + s + ")" }) + '"><span><b>' + esc(m.t) + "</b>" + (m.y ? ' <span class="meta">' + esc(m.y) + "</span>" : "") + '</span><span class="go">Read ' + ic("next") + "</span></a>").join("") + "</div></details>").join("") || '<div class="empty">Nothing matches “' + esc(q) + "”.</div>");
}
/* Individual articles are never needed for the list. The card below always works from the saved details; the article text is read live (and kept in this browser) only when the site allows it. */
const MIRART = () => { try{ return JSON.parse(localStorage.getItem("sa_mirart") || "{}"); }catch(_){ return {}; } };
function posterGrid(out, imgs){
  out.innerHTML = '<div class="postgrid">' + imgs.map((x, i) => '<button class="poster" data-i="' + i + '"><img loading="lazy" referrerpolicy="no-referrer" src="' + esc(x.th) + '" alt="' + esc(x.cap || "Eucharistic miracle poster") + '">' + (x.cap ? "<small>" + esc(x.cap) + "</small>" : "") + "</button>").join("") + "</div>";
  out.querySelectorAll(".poster").forEach((b) => b.onclick = () => { const x = imgs[+b.dataset.i]; const lb = document.createElement("div"); lb.className = "lightbox"; lb.innerHTML = '<button class="ghost" aria-label="Close">✕ Close</button><img referrerpolicy="no-referrer" src="' + esc(x.full) + '" alt="' + esc(x.cap) + '"><a class="ghost" target="_blank" rel="noopener" href="' + esc(x.full) + '">Open the full size ↗</a>'; lb.onclick = (e) => { if(e.target.tagName !== "A" && e.target.tagName !== "IMG") lb.remove(); }; document.addEventListener("keydown", function k(e){ if(e.key === "Escape"){ lb.remove(); document.removeEventListener("keydown", k); } }); document.body.appendChild(lb); });
}
async function openMiracle(o){
  const box = $("miBox"); const meta = MIR.data ? MIR.data.items.find((x) => x.u === o.u) : null;
  box.innerHTML = '<p><button class="ghost" id="miBack">' + ic("prev") + ' All miracles</button></p><div class="reader"><h2>' + esc(o.t) + '</h2>' + (meta ? '<p class="meta">' + [meta.s, meta.y, meta.c].filter(Boolean).map(esc).join(" · ") + "</p>" : "") + '<p class="row"><a class="primary" target="_blank" rel="noopener" href="' + esc(o.u) + '">' + ic("external") + ' Read the full account on miracolieucaristici.org</a><button class="ghost" id="miShare">' + ic("share") + ' Share</button></p><div id="miBody"><div class="empty">Loading the posters…</div></div></div>'; $("miBack").onclick = () => go("miracles");
  $("miShare").onclick = () => share(o.t, o.t + " — Eucharistic miracle", "miracles:r=" + pkd(o, ["t","u","s"], ["u"]));
  const credit = '<p class="meta">From the international exhibition of Eucharistic miracles; all rights remain with its authors. <a href="' + esc(o.u) + '" target="_blank" rel="noopener">Open the original ↗</a></p>';
  /* the miracle's own poster: the exhibition keeps it as en/<country>/<place>.html (and a PDF at en/download/<place>.pdf) */
  const el0 = $("miBody"); if(!el0) return;
  const um = String(o.u || "").match(/[?&]nat=([a-z0-9_]+)[^#]*?[?&]?wh=([a-z0-9_]+)/i) || (String(o.u || "").match(/[?&]wh=([a-z0-9_]+)/i) ? [null, (String(o.u).match(/[?&]nat=([a-z0-9_]+)/i) || [])[1], String(o.u).match(/[?&]wh=([a-z0-9_]+)/i)[1]] : null);
  const BASE = "https://www.miracolieucaristici.org/en/";
  if(um && um[1] && um[2]){
    const page = BASE + um[1] + "/" + um[2] + ".html", pdf = BASE + "download/" + um[2] + ".pdf";
    el0.innerHTML = '<div class="row" style="margin-bottom:8px"><a class="ghost" target="_blank" rel="noopener" href="' + esc(pdf) + '">' + ic("docs") + ' Poster as PDF ↗</a><a class="ghost" target="_blank" rel="noopener" href="' + esc(page) + '">' + ic("external") + " Open the poster ↗</a></div>" +
      '<div class="posterfit" id="miPf"><iframe title="Poster: ' + esc(o.t) + '" loading="lazy" referrerpolicy="no-referrer" src="' + esc(page) + '" style="width:1024px;height:1380px;border:0;background:#fff;transform-origin:0 0"></iframe></div>' + credit +
      '<p class="meta">If the poster stays blank, the exhibition may be blocking display inside other sites. Use “Open the poster” or the PDF above.</p>';
    const pf = $("miPf"), fr = pf.firstChild, fit = () => { const k = Math.min(1, pf.clientWidth / 1024); fr.style.transform = "scale(" + k + ")"; pf.style.height = Math.round(1380 * k) + "px"; }; fit(); window.addEventListener("resize", fit); setTimeout(fit, 300);
    return;
  }
  /* no poster address in the list entry: fall back to the pictures on the miracle's page, then the country's gallery */
  try{
    const html = await getText(o.u, { ms:20000 }); let imgs = galParse(html, o.u).imgs.filter((x) => !/thumb|banner|header|menu|flag|social|\bfb\b/i.test(x.th)); const el = $("miBody"); if(!el) return;
    if(imgs.length){ el.innerHTML = '<h3>Posters</h3><div id="miPos"></div>' + credit; posterGrid($("miPos"), imgs); return; }
    throw Object.assign(new Error("no pictures were found on the miracle’s page"), { kind:"parser" });
  }catch(e){
    const kind = e.kind || (/time/i.test(e.message) ? "timeout" : "network/CORS or proxy"); mErr("miracle posters", kind, o.u + " — " + e.message);
    const el = $("miBody"); if(!el) return;
    el.innerHTML = '<div class="note">The poster can’t be shown here right now. <a href="' + esc(o.u) + '" target="_blank" rel="noopener">Open it on miracolieucaristici.org ↗</a></div>' + credit;
  }
}
inits.miracles = (force, id, arg) => { if(!$("p-miracles").innerHTML || force !== true || arg) drawMiracles(arg); };

/* ---- home sections, top search ---- */
const HOME_SECS = [["hero","Search box","The big search box at the top"],["try","Suggestions under the search box","John 3:16, Memorare…"],["today","Liturgical day","Color, season and feast"],["readings","Today’s readings","Gospel and Epistle"],["saint","Saint of the day",""],["quote","Quote of the day",""],["editor","Editor’s choice",""],["articles","Latest articles",""],["library","Explore the library tiles",""]];
const HOME_ORD = ["today","readings","saint","quote","daily","editor","articles","library"];
function homeOrder(){ const o = (S.homeOrder || []).filter((k) => HOME_ORD.includes(k)); HOME_ORD.forEach((k) => { if(!o.includes(k)) o.push(k); }); return o; }
const HOME_GROUPS = [["today","readings","saint","quote"], ["daily","editor","articles","library"]];
const homeOn = (k) => !S.home || S.home[k] !== false;
function homeApply(root){
  const hide = (el, on) => { if(el) el.hidden = !on; };
  hide(root.querySelector("#homeForm"), homeOn("hero"));
  hide(root.querySelector(".tryrow"), homeOn("hero") && homeOn("try"));
  hide($("cToday"), homeOn("today")); hide($("cRead"), homeOn("readings")); hide($("cSaint"), homeOn("saint")); hide($("cQuote"), homeOn("quote"));
  const ord = homeOrder(); const idx = (k) => ord.indexOf(k);
  [["today","cToday"],["readings","cRead"],["saint","cSaint"],["quote","cQuote"]].forEach((q) => { const e = $(q[1]); if(e) e.style.order = idx(q[0]); });
  [["daily","hDaily"],["editor","hEd"],["articles","hArtsWrap"],["library","hLib"]].forEach((q) => { const e = $(q[1]); if(e) e.style.order = idx(q[0]); });
  hide($("hEd"), homeOn("editor")); hide($("hArtsWrap"), homeOn("articles")); hide($("hLib"), homeOn("library"));
  if(!homeOn("today") && !homeOn("readings") && !homeOn("saint") && !homeOn("quote")){ hide($("hDaily"), false); }
}
function topSearchInit(){
  const f = $("topSearch"); if(!f) return;
  f.hidden = !S.topSearch;
  if(f.dataset.b) return; f.dataset.b = "1";
  f.onsubmit = (e) => { e.preventDefault(); const q = $("topQ").value.trim(); if(q) webSearch(q); };
  $("topSite").onclick = () => { const q = $("topQ").value.trim(); go("home"); setTimeout(() => { const hq = $("homeQ"); if(hq) hq.value = q; runSiteSearch(q); }, 80); };
}
function settingsExtras(root){
  const box = root.querySelector("#stExtra"); if(!box) return;
  box.innerHTML =
    '<h2 style="margin-top:24px">Top bar</h2><div class="card">' + sw("stTop", "Show a search box in the top bar", "Handy on wide screens. Off by default.", !!S.topSearch) + sw("stEdBtn", "Show an Editor’s choice on/off button", "A star button in the top bar. Off by default.", !!S.edBtn) + '</div>' +
    '<h2 style="margin-top:24px">Home page</h2><div class="card"><p class="meta" style="margin-top:0">Choose what shows on the home page.</p>' + HOME_SECS.map((q) => sw("hm_" + q[0], q[1], q[2], homeOn(q[0]))).join("") + '</div>' +
    '<h2 style="margin-top:24px">Home page order</h2><div class="card"><p class="meta" style="margin-top:0">Use the arrows to move things up or down. The four daily cards are ordered among themselves, and the page sections among themselves.</p><div id="hmOrd"></div></div>' +
    (S.editors ? '<h2 style="margin-top:24px">Editor’s choice options</h2><div class="card">' + sw("stEdSide", "Show on the right side (wide screens)", "Keeps the editor’s choice in a column beside the page instead of above it.", !!S.edSide) +
      '<p class="meta">Show editor’s choice for:</p>' + ED_ALL.map((k) => sw("edk_" + k, edLabel(k), "", edOn(k))).join("") + '</div>' : "");
  const save = () => { saveS(); renderChrome(); homeDirty(); };
  const NAMES = { today:"Liturgical day card", readings:"Readings card", saint:"Saint of the day card", quote:"Quote card", daily:"Today block (the cards above)", editor:"Editor’s choice", articles:"Latest articles", library:"Library tiles" };
  const drawOrd = () => { const ord = homeOrder(); $("hmOrd").innerHTML = HOME_GROUPS.map((g) => '<div class="ordgrp">' + ord.filter((k) => g.includes(k)).map((k, n, arr) => '<div class="ordrow"><span>' + NAMES[k] + '</span><span><button class="ghost" data-mv="' + k + '" data-d="-1" aria-label="Move up"' + (n === 0 ? " disabled" : "") + '>▲</button><button class="ghost" data-mv="' + k + '" data-d="1" aria-label="Move down"' + (n === arr.length - 1 ? " disabled" : "") + '>▼</button></span></div>').join("") + "</div>").join("");
    $("hmOrd").querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => { const k = b.dataset.mv, d = +b.dataset.d; const o = homeOrder(); const g = HOME_GROUPS.find((x) => x.includes(k)); const sub = o.filter((y) => g.includes(y)); const i = sub.indexOf(k), j = i + d; if(j < 0 || j >= sub.length) return; const A = o.indexOf(sub[i]), B = o.indexOf(sub[j]); [o[A], o[B]] = [o[B], o[A]]; S.homeOrder = o; save(); drawOrd(); }); };
  drawOrd();
  $("stEdBtn").onchange = () => { S.edBtn = $("stEdBtn").checked; saveS(); edBtnSync(); };
  $("stTop").onchange = () => { S.topSearch = $("stTop").checked; topSearchInit(); saveS(); };
  HOME_SECS.forEach((q) => { $("hm_" + q[0]).onchange = (e) => { S.home = S.home || {}; S.home[q[0]] = e.target.checked; save(); }; });
  if($("stEdSide")) $("stEdSide").onchange = (e) => { S.edSide = e.target.checked; saveS(); edRender(); };
  collapsify(box);
  ED_ALL.forEach((k) => { const el = $("edk_" + k); if(el) el.onchange = (e) => { S.edKinds = S.edKinds || {}; S.edKinds[k] = e.target.checked; saveS(); edRender(); }; });
}

const edLabel = (k) => ({ prayers:"Prayers", bible:"Bible passages", catechism:"Catechism pages", saints:"Saints", shopItems:"Shop items", shopStores:"Shops", articles:"Articles", writers:"Writers", podcasts:"Podcasts", episodes:"Podcast episodes", youtube:"YouTube channels", hub:"Catholic Hub websites" }[k] || k);
let _edW = 0; window.addEventListener("resize", () => { const w = window.innerWidth >= 1280; if(w !== _edW){ _edW = w; try{ edRender(); }catch(e){} } });


const edTitleKey = (s) => String(s || "").toLowerCase().replace(/\s*\(?\blatin\)?\s*$/i, "").trim();
const edPickPrayer = (p) => S.editors && edOn("prayers") && edList("prayers").some((raw) => { const t = edTitleKey(typeof raw === "string" ? raw : (raw.title || raw.name)); return t && (t === String(p.id).toLowerCase() || t === p.t.toLowerCase()); });
const edPickArticle = (a) => S.editors && edOn("articles") && edList("articles").some((raw) => { const o = typeof raw === "string" ? { title:raw } : raw; const u = edHttp(o.url); return (u && a.link && u.replace(/\/$/, "") === String(a.link).replace(/\/$/, "")) || (o.title && String(o.title).toLowerCase() === String(a.title).toLowerCase()); });
const EDCHIP = ' <span class="chip edchip">★ Editor’s choice</span>';

function edToggleBtn(){
  const b = $("edBtn"); if(!b || b.dataset.b) return; b.dataset.b = "1";
  b.onclick = () => { S.editors = !S.editors; S.edTouched = true; saveS(); edBtnSync(); homeDirty(); edRender(); const pg = location.hash.slice(1).split(":")[0]; try{ ({ podcasts:drawPodList, hub:drawHub, prayers:drawPrayers, articles:() => inits.articles(true) }[pg] || (() => {}))(); }catch(e){} const st = $("stEd"); if(st) st.checked = S.editors; toast(S.editors ? "Editor’s choice on" : "Editor’s choice off"); };
}

/* ---- Eucharistic miracle posters (the gallery pages of miracolieucaristici.org, read when you open this tab) ---- */
const GAL = "https://www.miracolieucaristici.org/galleria/en/galleria.html";
const POS = { cat:"", cats:null, cache:{} };
function galParse(html, base){
  const doc = new DOMParser().parseFromString(html, "text/html"); const abs = (u) => { try{ return new URL(String(u).trim().replace(/&amp;/g, "&"), base).href; }catch(e){ return ""; } };
  const isImg = (u) => /\.(jpe?g|png|webp)(\?|$)/i.test(u) && !/\/css\/|icon|logo|sprite|arrow|bullet|button|earth\.gif/i.test(u);
  const cats = [], seenC = new Set(); doc.querySelectorAll("a[href*='wh=']").forEach((a) => { const m = (a.getAttribute("href") || "").match(/wh=([^&#]+)/); const t = a.textContent.replace(/\s+/g, " ").trim(); if(m && t && !seenC.has(m[1])){ seenC.add(m[1]); cats.push({ slug:decodeURIComponent(m[1]), label:t }); } });
  const imgs = [], seen = new Set(); const add = (thumb, full, cap) => { thumb = abs(thumb); full = abs(full || thumb); if(!thumb || !isImg(thumb) || seen.has(full)) return; seen.add(full); imgs.push({ th:thumb, full:isImg(full) ? full : thumb, cap:(cap || "").replace(/\s+/g, " ").trim() }); };
  doc.querySelectorAll("img").forEach((im) => { const src = im.getAttribute("data-src") || im.getAttribute("data-original") || im.getAttribute("src") || ""; const a = im.closest("a"); const href = a ? a.getAttribute("href") || "" : ""; const full = im.getAttribute("data-full") || im.getAttribute("data-large") || (isImg(abs(href)) ? href : src); add(src, full, im.getAttribute("alt") || im.getAttribute("title") || (a && a.getAttribute("title")) || ""); });
  doc.querySelectorAll("a[href]").forEach((a) => { const h = abs(a.getAttribute("href")); if(isImg(h)) add(h, h, a.textContent || a.getAttribute("title") || ""); });
  doc.querySelectorAll("[style*='url(']").forEach((e) => { const m = (e.getAttribute("style") || "").match(/url\(['"]?([^'")]+)/); if(m) add(m[1], m[1], e.getAttribute("title") || ""); });
  if(imgs.length < 2){ const re = /["'(=]\s*([^"'()\s<>]+\.(?:jpe?g|png|webp))/gi; let m; const all = html; while((m = re.exec(all))) add(m[1], m[1], ""); }
  return { cats, imgs };
}
const POSTER_CATS = [["", "All"], ["argentina", "Argentina"], ["austria", "Austria"], ["belgio", "Belgium"], ["colombia", "Colombia"], ["croazia", "Croatia"], ["egitto", "Egypt"], ["francia", "France"], ["germania", "Germany"], ["india", "India"], ["isole_della_martinica", "Martinique"], ["isole_della_reunion", "Réunion"], ["italia", "Italy"], ["messico", "Mexico"], ["olanda", "Netherlands"], ["peru", "Peru"], ["polonia", "Poland"], ["portogallo", "Portugal"], ["spagna", "Spain"], ["svizzera", "Switzerland"], ["venezuela", "Venezuela"], ["comunioni_prodigiose", "Prodigious Communions"], ["santi", "Saints"], ["madonna", "Madonna"], ["mappa_dei_miracoli", "Map of the miracles"], ["presentazione_della_mostra", "About the exhibition"]];
let POSIDX;
async function loadPosterIndex(){
  if(POSIDX !== undefined) return POSIDX;
  const j = await mirLocal("miracle-posters.json", "poster index", (x) => x && Array.isArray(x.categories) && x.categories.length >= 5);
  return POSIDX = j;
}
async function drawPosters(box){
  box.innerHTML = '<p class="meta">The exhibition’s posters, from <a href="' + GAL + '" target="_blank" rel="noopener">the gallery on miracolieucaristici.org</a>. Choose a country or theme.</p><div id="poCats" class="chips"></div><div id="poBox"><div class="empty">Loading the posters…</div></div><div id="poTech"></div>';
  const tech = () => { const t = $("poTech"); if(t) t.innerHTML = mirTech(); };
  try{
    const idx = await loadPosterIndex();
    let cats;
    if(idx) cats = [{ slug:"", label:"All" }].concat(idx.categories.map((c) => ({ slug:c.slug, label:c.label })));
    else { if(!POS.cats){ try{ const h = await getText(GAL, { ms:25000 }); POS.cats = galParse(h, GAL).cats; }catch(er){ mErr("gallery", /time/i.test(er.message) ? "timeout" : "network/CORS", er.message); POS.cats = []; } } cats = POS.cats.length ? POS.cats : POSTER_CATS.map((x) => ({ slug:x[0], label:x[1] })); }
    if(POS.cat === undefined || !cats.some((c) => c.slug === POS.cat)) POS.cat = cats[0].slug;
    $("poCats").innerHTML = cats.map((c) => '<button class="chip" data-c="' + esc(c.slug) + '" aria-pressed="' + (POS.cat === c.slug) + '">' + esc(c.label) + "</button>").join("");
    $("poCats").querySelectorAll("[data-c]").forEach((b) => b.onclick = () => { POS.cat = b.dataset.c; drawPosters(box); });
    const slug = POS.cat; let d = POS.cache[slug];
    if(!d && idx){ const list = slug ? ((idx.categories.find((c) => c.slug === slug) || {}).items || []) : idx.categories.reduce((a, c) => a.concat(c.items || []), []); if(list.length) d = POS.cache[slug] = { imgs:list.map((x) => ({ th:x.th, full:x.full, cap:x.cap })), cats:[] }; }
    if(!d){ try{ const h = await getText(slug ? GAL + "?wh=" + encodeURIComponent(slug) : GAL, { ms:25000 }); d = POS.cache[slug] = galParse(h, GAL); }catch(er){ mErr("gallery page", /time/i.test(er.message) ? "timeout" : "network/CORS", (slug || "all") + " — " + er.message); d = { imgs:[], cats:[] }; } }
    const out = $("poBox"); if(!out) return;
    if(!d.imgs.length){ const pu = GAL + (slug ? "?wh=" + encodeURIComponent(slug) : ""); out.innerHTML = '<div class="note">The poster pictures can’t be listed here right now, so here is the exhibition’s own page. <a href="' + pu + '" target="_blank" rel="noopener">Open it on miracolieucaristici.org ↗</a></div>' + '<div class="mifit"><iframe title="Eucharistic miracle posters" loading="lazy" referrerpolicy="no-referrer" src="' + esc(pu) + '"></iframe></div>'; tech(); return; }
    out.innerHTML = '<div class="postgrid">' + d.imgs.map((x, i) => '<button class="poster" data-i="' + i + '"><img loading="lazy" referrerpolicy="no-referrer" src="' + esc(x.th) + '" alt="' + esc(x.cap || "Eucharistic miracle poster") + '">' + (x.cap ? "<small>" + esc(x.cap) + "</small>" : "") + "</button>").join("") + "</div>" + (idx && idx.updated ? '<p class="meta">Poster list updated ' + esc(dateLabel(idx.updated)) + ". The pictures load from miracolieucaristici.org.</p>" : "");
    out.querySelectorAll(".poster").forEach((b) => b.onclick = () => { const x = d.imgs[+b.dataset.i]; const lb = document.createElement("div"); lb.className = "lightbox"; lb.innerHTML = '<button class="ghost" aria-label="Close">✕ Close</button><img referrerpolicy="no-referrer" src="' + esc(x.full) + '" alt="' + esc(x.cap) + '"><a class="ghost" target="_blank" rel="noopener" href="' + esc(x.full) + '">Open the full size ↗</a>'; lb.onclick = (e) => { if(e.target.tagName !== "A" && e.target.tagName !== "IMG") lb.remove(); }; document.addEventListener("keydown", function k(e){ if(e.key === "Escape"){ lb.remove(); document.removeEventListener("keydown", k); } }); document.body.appendChild(lb); });
    tech();
  }catch(e){ mErr("posters", "script", e.message); const out = $("poBox"); if(out) out.innerHTML = '<div class="err">The posters couldn’t be loaded here right now. <a href="' + GAL + '" target="_blank" rel="noopener">Open the gallery ↗</a></div>'; tech(); }
}

/* ---- Settings: reorderable page list, collapsible sections ---- */
function drawPagesSetting(root, save){
  const box = $("stPages"); if(!box) return; let g = null, h = "";
  orderedPages().filter((q) => q[0] !== "home" && q[0] !== "settings").forEach((q) => { if(q[3] !== g){ g = q[3]; h += '<div class="meta" style="margin:10px 0 2px"><b>' + esc(g || "Other") + "</b></div>"; } h += '<div class="pgrow">' + sw("tab_" + q[0], q[1], "", tabOn(q[0])) + '<span class="pgmv"><button class="ghost" data-mv="' + q[0] + '" data-d="-1" aria-label="Move ' + esc(q[1]) + ' up">▲</button><button class="ghost" data-mv="' + q[0] + '" data-d="1" aria-label="Move ' + esc(q[1]) + ' down">▼</button></span></div>'; });
  box.innerHTML = h;
  PAGES.forEach((q) => { const el = $("tab_" + q[0]); if(el) el.onchange = () => { S.tabs = S.tabs || {}; S.tabs[q[0]] = el.checked; save(); buildNav(); route(true); }; });
  box.querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => { const id = b.dataset.mv, d = +b.dataset.d; const all = orderedPages(); const me = all.find((p) => p[0] === id); const grp = all.filter((p) => p[3] === me[3]); const i = grp.indexOf(me), j = i + d; if(j < 0 || j >= grp.length) return; const ids = all.map((p) => p[0]); const A = ids.indexOf(grp[i][0]), B = ids.indexOf(grp[j][0]); [ids[A], ids[B]] = [ids[B], ids[A]]; S.navOrder = ids; save(); buildNav(); drawPagesSetting(root, save); });
}
const SETOPEN = new Set(["Appearance"]);
function collapsify(root){
  if(!root) return; let cur = null;
  [...root.children].forEach((k) => {
    if(k.tagName === "H2"){ const t = k.textContent; cur = document.createElement("details"); cur.className = "setsec"; const s = document.createElement("summary"); s.textContent = t; cur.append(s); if(SETOPEN.has(t)) cur.open = true; cur.addEventListener("toggle", () => { if(cur.open) SETOPEN.add(t); else SETOPEN.delete(t); }); k.replaceWith(cur); }
    else if(k.id === "stExtra"){ cur = null; }
    else if(cur) cur.append(k);
  });
}

/* ---- YouTube channels ---- */
const YT = { q:"" };
const ytUrl = (c) => c[3] ? "https://www.youtube.com/@" + c[3] : "https://www.youtube.com/results?search_query=" + encodeURIComponent(c[0]) + "&sp=EgIQAg%253D%253D";
function drawYouTube(){
  const root = $("p-youtube");
  if(!root.dataset.b){ root.dataset.b = "1"; root.innerHTML = '<h1>YouTube</h1><p class="lead">Catholic channels worth subscribing to. Each opens on YouTube.</p><div class="field"><input class="f" id="ytQ" type="search" autocomplete="off" placeholder="Search channels…" aria-label="Search channels"></div><div id="ytList"></div>'; let t; $("ytQ").oninput = () => { YT.q = $("ytQ").value; clearTimeout(t); t = setTimeout(fillYouTube, 120); }; }
  fillYouTube();
}
function fillYouTube(){
  const q = YT.q.trim(); const ed = S.editors && edOn("youtube") ? edList("youtube").map((x) => String(typeof x === "string" ? x : x.title || x.name || "").toLowerCase()) : [];
  const isEd = (c) => ed.includes(c[0].toLowerCase());
  const l = YT_CH.filter((c) => !q || fz(q, c[0] + " " + c[1] + " " + c[2])).sort((a, b) => isEd(b) - isEd(a));
  $("ytList").innerHTML = l.length ? '<div class="grid g2">' + l.map((c) => '<div class="card yt"><div class="ytav">' + esc(c[0].replace(/[^A-Za-z]/g, "").slice(0, 1).toUpperCase()) + '</div><div><h3>' + esc(c[0]) + (isEd(c) ? EDCHIP : "") + '</h3><div class="meta">' + esc(c[1]) + "</div><p>" + esc(c[2]) + '</p><a class="primary" href="' + esc(ytUrl(c)) + '" target="_blank" rel="noopener">' + ic("play") + " " + (c[3] ? "Open channel" : "Find on YouTube") + " " + ic("external") + "</a></div></div>").join("") + "</div>" : '<div class="empty">Nothing matches “' + esc(q) + "”.</div>";
}
inits.youtube = () => drawYouTube();
