/* ---------- Editor's choice (set in config.json, shown only when the visitor turns it on in Settings) ---------- */
function edList(kind){ const v = SITE.editors && SITE.editors[kind]; return Array.isArray(v) ? v.filter((x) => x != null && x !== "") : []; }
const ED_PAGES = { prayers:["prayers"], bible:["bible"], catechism:["catechism"], saints:["saints"], shopping:["shopItems", "shopStores"], articles:["articles", "writers"] };
const ED_LABEL = { prayers:"Prayers", bible:"Bible", catechism:"Catechism", saints:"Saints", shopItems:"Shop picks", shopStores:"Stores we like", articles:"Articles", writers:"Writers" };
const edHttp = (u) => { try{ const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ""; }catch(e){ return ""; } };
function edItems(kind){
  const out = [];
  edList(kind).forEach((raw) => {
    const o = typeof raw === "string" ? { title:raw } : raw; const title = String(o.title || o.name || o.ref || o.url || "").trim(); const url = edHttp(o.url); let act = null, label = title, note = o.note || "";
    if(kind === "prayers"){ const lc = title.toLowerCase(); const pr = PRAYERS.find((x) => x.id === lc || x.t.toLowerCase() === lc || x.t.toLowerCase().includes(lc)); if(pr){ label = pr.t; act = () => go("prayer", pr.id); } }
    else if(kind === "bible"){ act = () => go("bible", title); }
    else if(kind === "catechism"){ const m = title.match(/(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?/); if(m && /ccc|catechism of the catholic|^\d/i.test(title)){ act = () => go("ccc", m[1] + (m[2] ? "-" + m[2] : "")); } }
    else if(kind === "saints"){ act = () => go("saint", title); }
    else if(kind === "writers"){ act = () => { go("articles"); let n = 0; const t = setInterval(() => { const s = $("arSrc"); if((s && [...s.options].some((op) => op.value === title)) || ++n > 40){ clearInterval(t); if(s){ s.value = title; s.dispatchEvent(new Event("change")); } } }, 250); }; }
    else if(kind === "shopStores"){ const st = STORES.find((x) => x.id === title.toLowerCase() || x.name.toLowerCase() === title.toLowerCase()); if(st){ label = st.name; out.push({ label, href:st.site, note }); return; } }
    if(!act && url){ out.push({ label:label === url ? hostOf(url) : label, href:url, img:edHttp(o.img), price:o.price || "", note }); return; }
    if(act) out.push({ label, act, note, img:edHttp(o.img), price:o.price || "" });
    else if(label) out.push({ label, search:true, note });
  });
  return out;
}
function edRender(page){
  document.querySelectorAll(".edstrip").forEach((e) => { e.hidden = true; });
  const kinds = ED_PAGES[page]; if(!kinds || !S.editors) return;
  const sec = $("p-" + page); if(!sec) return;
  let box = $("ed-" + page); if(!box){ box = document.createElement("div"); box.id = "ed-" + page; box.className = "edstrip"; sec.parentNode.insertBefore(box, sec); }
  let html = "", n = 0;
  kinds.forEach((k) => { const items = edItems(k); if(!items.length) return; n += items.length;
    html += '<div class="edrow"><b>' + ED_LABEL[k] + ':</b> ' + items.map((it, i) => it.href ? '<a class="chip edchip" target="_blank" rel="noopener" href="' + esc(it.href) + '">' + (it.img ? '<img src="' + esc(it.img) + '" alt="" width="22" height="22" loading="lazy" referrerpolicy="no-referrer"> ' : "") + esc(it.label) + (it.price ? " · " + esc(it.price) : "") + " ↗</a>" : '<button class="chip edchip" data-k="' + k + '" data-i="' + i + '">' + esc(it.label) + "</button>").join(" ") + "</div>"; });
  if(!n){ box.hidden = true; return; }
  box.hidden = false; box.innerHTML = '<div class="card edcard"><div class="kicker">★ Editor’s choice</div>' + html + "</div>";
  box.querySelectorAll("button[data-k]").forEach((b) => b.onclick = () => { const it = edItems(b.dataset.k)[+b.dataset.i]; if(it && it.act) it.act(); else if(it && it.search) webSearch(it.label); });
}

/* ---------- Books (FishEaters Catholic Library) ---------- */
const BK = { q:"", items:null, err:false, updated:"" };
const BK_URL = "https://www.fisheaters.com/catholiclibrary.html";
function loadBooks(){
  return memo("books", async () => {
    const sn = await snap("books"); if(sn && sn.items && sn.items.length > 20){ BK.updated = sn.updated || ""; return sn.items; }
    const html = await getText(BK_URL, { ms:25000 }); const items = parseLibrary(html, FE); if(items.length < 20) throw new Error("no items"); return items;
  });
}
const bkKind = (k) => ({ pdf:"PDF", mp3:"Audio", html:"Page", epub:"eBook", mobi:"eBook", txt:"Text", doc:"Document", docx:"Document", zip:"Download" }[k] || (k || "File").toUpperCase());
function drawBooks(){
  const root = $("p-books");
  root.innerHTML = '<h1>Books</h1><p class="lead">The FishEaters Catholic Library: Bibles, catechisms, the Church Fathers, saints, devotions and more. Every book opens from FishEaters; nothing is copied to this site.</p><form class="field" id="bkForm"><input class="f" id="bkQ" value="' + esc(BK.q) + '" placeholder="Search titles and sections" aria-label="Search books"></form><div id="bkList"><div class="empty">Loading the library…</div></div>';
  $("bkQ").oninput = () => { BK.q = $("bkQ").value; fillBooks(); };
  $("bkForm").onsubmit = (e) => e.preventDefault();
  if(isMuted(FE)){ $("bkList").innerHTML = '<div class="note">FishEaters is muted in the Catholic Hub. Unmute it there to see the library.</div>'; return; }
  loadBooks().then((items) => { BK.items = items; fillBooks(); }).catch(() => { $("bkList").innerHTML = '<div class="err">Couldn’t read the library list from here right now. <a href="' + BK_URL + '" target="_blank" rel="noopener">Open the FishEaters Catholic Library ↗</a></div>'; });
}
function fillBooks(){
  const box = $("bkList"); if(!box || !BK.items) return; const q = BK.q.trim().toLowerCase();
  const list = BK.items.filter((b) => !q || (b.t + " " + b.s + " " + (b.n || "")).toLowerCase().includes(q)); const groups = new Map(); list.forEach((b) => { if(!groups.has(b.s)) groups.set(b.s, []); groups.get(b.s).push(b); });
  box.innerHTML = '<p class="meta">' + list.length + " of " + BK.items.length + " items" + (BK.updated ? " · list saved " + esc(BK.updated.slice(0, 10)) : "") + ' · from <a href="' + BK_URL + '" target="_blank" rel="noopener">FishEaters</a>. Most files are PDFs, some are audio.</p>' + ([...groups].map(([s, arr]) => "<details" + (q || groups.size === 1 ? " open" : "") + ' class="card bkgrp"><summary><b>' + esc(s) + '</b> <span class="meta">(' + arr.length + ")</span></summary><div class=\"list\">" + arr.map((b) => '<a class="item" target="_blank" rel="noopener" href="' + esc(edHttp(b.u)) + '">' + ic(b.k === "mp3" ? "headphones" : "docs") + "<span><b>" + esc(b.t) + "</b>" + (b.n ? "<small>" + esc(b.n) + "</small>" : "") + '</span><span class="go">' + bkKind(b.k) + " " + ic("external") + "</span></a>").join("") + "</div></details>").join("") || '<div class="empty">Nothing matches “' + esc(BK.q) + "”.</div>");
}
inits.books = (force) => { if(!$("p-books").innerHTML || force !== true) drawBooks(); };
