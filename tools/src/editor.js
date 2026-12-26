/* ===== Editor copy (editor.html only): pick things with a star, then export config.json ===== */
if(window.EDITOR_MODE){ (function(){
  const KINDS = [["prayers","Prayers"],["bible","Bible passages"],["catechism","Catechism pages"],["saints","Saints"],["shopItems","Shop items"],["shopStores","Shops"],["articles","Articles"],["writers","Writers"],["podcasts","Podcasts"],["episodes","Podcast episodes"],["youtube","YouTube channels"],["hub","Catholic Hub sites"]];
  let PICKS = {}, BASE = {}, DEFON = false;
  const keyOf = (e) => String(typeof e === "string" ? e : (e.url || e.title || e.name || e.ref || "")).toLowerCase().replace(/\s*\(?\blatin\)?\s*$/i, "").replace(/\/$/, "").trim();
  const list = (k) => (PICKS[k] = Array.isArray(PICKS[k]) ? PICKS[k] : []);
  const idx = (k, e) => list(k).findIndex((x) => keyOf(x) === keyOf(e));
  const persist = () => { try{ localStorage.setItem("sa_picks", JSON.stringify({ picks:PICKS, defOn:DEFON })); }catch(_){} };
  const refresh = () => { persist(); try{ edRender(); }catch(_){} paintBtns(); paintPanel(); };
  function toggle(k, e){ const i = idx(k, e); if(i >= 0) list(k).splice(i, 1); else list(k).push(e); refresh(); }
  function paintBtns(){ document.querySelectorAll(".edp[data-k]").forEach((b) => { const e = JSON.parse(b.dataset.e); const on = idx(b.dataset.k, e) >= 0 && (!b.dataset.lat || !!(list(b.dataset.k)[idx(b.dataset.k, e)] || {}).latin === (b.dataset.lat === "1")); b.setAttribute("aria-pressed", on); b.textContent = (on ? "★ Picked" : "☆ Pick") + (b.dataset.lat === "1" ? " (Latin)" : ""); }); }
  function mk(k, e, extra){ const b = document.createElement("button"); b.type = "button"; b.className = "edp"; b.dataset.k = k; b.dataset.e = JSON.stringify(e); if(extra) b.dataset.lat = extra; b.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); const en = JSON.parse(b.dataset.e); if(extra === "1"){ const i = idx(k, en); if(i >= 0 && list(k)[i].latin){ list(k).splice(i, 1); refresh(); return; } if(i >= 0) list(k).splice(i, 1); list(k).push({ title:en, latin:true }); refresh(); return; } if(extra === "0"){ const i = idx(k, en); if(i >= 0 && !list(k)[i].latin){ list(k).splice(i, 1); refresh(); return; } if(i >= 0) list(k).splice(i, 1); list(k).push(en); refresh(); return; } toggle(k, en); }; return b; }
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").replace(/★ Editor’s choice/g, "").trim() : "");
  const once = (el, fn) => { if(el.dataset.edd) return; el.dataset.edd = "1"; fn(); };
  function decorate(){
    document.querySelectorAll('.reader[id^="pr-"]').forEach((c) => once(c, () => { const t = txt(c.querySelector("h2")); const row = document.createElement("div"); row.className = "edprow"; row.append(mk("prayers", t, "0")); if(c.querySelector('[data-l="la"]')) row.append(mk("prayers", t, "1")); c.querySelector("h2").after(row); }));
    document.querySelectorAll("#saList .card").forEach((c) => once(c, () => { const h = c.querySelector("h3"); if(h) h.after(mk("saints", txt(h))); }));
    document.querySelectorAll("#arList button.item[data-a], #miList button.item[data-a]").forEach((b) => once(b, () => { const a = (ART.items || []).find((x) => x.id === b.dataset.a); if(!a) return; const w = document.createElement("div"); w.className = "edprow"; w.append(mk("articles", a.link ? { title:a.title, url:a.link } : { title:a.title, mine:String(a.id).replace(/^mine:/, "") })); b.after(w); }));
    const src = $("arSrc"); if(src) once(src, () => { const b = mk("writers", ""); b.dataset.dyn = "1"; b.onclick = (ev) => { ev.preventDefault(); const v = src.value; if(!v || v === "all"){ toast("Choose a source in the list first"); return; } toggle("writers", v); }; b.dataset.e = "\"\""; b.textContent = "☆ Pick this source"; src.after(b); });
    document.querySelectorAll("#shGrid .prodw").forEach((w) => once(w, () => { const a = w.querySelector("a.prod"); if(!a) return; const img = w.querySelector("img"); const sp = w.querySelector("span"); const price = sp ? (sp.textContent.split(" · ")[0] || "") : ""; const e = { title:txt(w.querySelector("b")), url:a.href }; if(img && img.src && img.src.length < 300) e.img = img.src; if(/\d/.test(price)) e.price = price; const b = mk("shopItems", e); b.classList.add("float"); w.append(b); }));
    document.querySelectorAll("#shDir .card").forEach((c) => once(c, () => { const h = c.querySelector("h3"); const st = h && STORES.find((s) => s.name === txt(h)); if(st) h.after(mk("shopStores", st.id)); }));
    document.querySelectorAll("#podList .pod[data-i]").forEach((p) => once(p, () => { const pd = PODCASTS[+p.dataset.i]; if(pd) p.append(mk("podcasts", pd[0])); }));
    document.querySelectorAll("#psList .eprow[data-ep]").forEach((r) => once(r, () => { const h = document.querySelector("#psHead h1"); const t = r.querySelector(".epinfo b"); if(!t || !h) return; r.querySelector(".epinfo").append(mk("episodes", { title:t.textContent, show:h.textContent, url:r.dataset.ep })); }));
    document.querySelectorAll("#ytList .yt").forEach((c) => once(c, () => { const h = c.querySelector("h3"); const nm = h && YT_CH.find((x) => h.textContent.indexOf(x[0]) === 0); if(nm) h.after(mk("youtube", nm[0])); }));
    document.querySelectorAll("#p-hub .list .item").forEach((it) => once(it, () => { const b = it.querySelector("b"); if(!b) return; const w = document.createElement("div"); w.className = "edprow"; w.append(mk("hub", txt(b))); it.after(w); }));
    const cc = document.querySelector("#cccOut .reader .meta"); if(cc) once(cc, () => { const m = cc.textContent.match(/§§?\s*(\d+)(?:\s*[–-]\s*(\d+))?/); if(m) cc.after(mk("catechism", "CCC " + m[1] + (m[2] ? "-" + m[2] : ""))); });
    const sb = $("selBar"); if(sb && SEL.ref && SEL.set && SEL.set.size) { let b = sb.querySelector(".edp"); const nums = [...SEL.set].map(Number).sort((a, b) => a - b); const ref = SEL.ref.name + " " + SEL.ref.ch + ":" + compress(nums); if(!b){ b = mk("bible", ref); sb.insertBefore(b, sb.firstChild.nextSibling); } else if(b.dataset.e !== JSON.stringify(ref)){ b.dataset.e = JSON.stringify(ref); } paintBtns(); }
    paintBtns();
  }
  /* panel */
  function exportObj(){ const out = Object.assign({}, BASE); out.editorsDefault = !!DEFON; const e = {}; KINDS.forEach(([k]) => { if(list(k).length) e[k] = list(k); }); out.editors = e; return out; }
  function paintPanel(){
    const p = $("edPanel"); const n = KINDS.reduce((s, [k]) => s + list(k).length, 0); const tb = $("edTog"); if(tb) tb.textContent = "★ Editor’s picks (" + n + ")";
    if(!p || p.hidden) return;
    $("edPanelBody").innerHTML = KINDS.map(([k, l]) => list(k).length ? "<h4>" + l + "</h4>" + list(k).map((e, i) => '<div class="edpr"><span>' + esc(typeof e === "string" ? e : (e.title || e.url || e.name || "")) + (e && e.latin ? " (Latin)" : "") + '</span><button class="ghost" data-rm="' + k + ":" + i + '" aria-label="Remove">✕</button></div>').join("") : "").join("") || '<p class="meta">Nothing picked yet. Browse the site and press ☆ Pick on anything you want to recommend.</p>';
    $("edPanelBody").querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => { const [k, i] = b.dataset.rm.split(":"); list(k).splice(+i, 1); refresh(); });
    $("edDef").checked = DEFON;
  }
  const download = () => { const t = JSON.stringify(exportObj(), null, 2); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type:"application/json" })); a.download = "config.json"; document.body.append(a); a.click(); a.remove(); };
  function build(){
    document.title = "Editor — " + document.title;
    const bar = document.createElement("div"); bar.id = "edBanner"; bar.innerHTML = "<b>Editor copy.</b> Press ☆ Pick on things you want to recommend. Nothing here changes the public site until you upload the exported <code>config.json</code>."; document.body.prepend(bar);
    const tg = document.createElement("button"); tg.id = "edTog"; tg.className = "primary"; document.body.append(tg);
    const p = document.createElement("div"); p.id = "edPanel"; p.hidden = true; p.innerHTML = '<div class="row" style="justify-content:space-between"><h3 style="margin:0">Editor’s picks</h3><button class="ghost" id="edClose" aria-label="Close">✕</button></div><label class="edsw"><input type="checkbox" id="edDef"> Editor’s choice is <b>on by default</b> for visitors</label><div id="edPanelBody"></div><div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="primary" id="edExp">Download config.json</button><button class="ghost" id="edCopy">Copy JSON</button><button class="ghost" id="edImp">Import…</button><button class="ghost" id="edClr">Clear all</button></div><textarea id="edTxt" class="f" rows="6" placeholder="Paste a config.json here, then press Load" hidden></textarea><button class="ghost" id="edLoad" hidden>Load</button><p class="meta">Upload the downloaded file to your repository as <b>config.json</b> (replace the old one).</p>'; document.body.append(p);
    tg.onclick = () => { p.hidden = !p.hidden; paintPanel(); }; $("edClose").onclick = () => { p.hidden = true; };
    $("edDef").onchange = () => { DEFON = $("edDef").checked; persist(); };
    $("edExp").onclick = download; $("edCopy").onclick = async () => { const t = JSON.stringify(exportObj(), null, 2); try{ await navigator.clipboard.writeText(t); toast("Copied"); }catch(e){ $("edTxt").hidden = false; $("edTxt").value = t; } };
    $("edImp").onclick = () => { $("edTxt").hidden = false; $("edLoad").hidden = false; };
    $("edLoad").onclick = () => { try{ const c = JSON.parse($("edTxt").value); if(c.editors && typeof c.editors === "object"){ PICKS = c.editors; DEFON = !!c.editorsDefault; BASE = Object.assign({}, c); delete BASE.editors; delete BASE.editorsDefault; $("edTxt").hidden = true; $("edLoad").hidden = true; refresh(); toast("Loaded"); } else toast("That isn’t a config.json"); }catch(e){ toast("That isn’t valid JSON"); } };
    $("edClr").onclick = () => { if(confirm("Remove every pick?")){ PICKS = {}; refresh(); } };
    new MutationObserver(() => { clearTimeout(build.t); build.t = setTimeout(decorate, 120); }).observe(document.body, { childList:true, subtree:true });
    decorate(); paintPanel();
  }
  (async () => {
    let cfg = {}; try{ const r = await fetch("config.json?v=" + Date.now(), { cache:"no-cache" }); if(r.ok) cfg = await r.json(); }catch(_){}
    let saved = null; try{ saved = JSON.parse(localStorage.getItem("sa_picks") || "null"); }catch(_){}
    BASE = Object.assign({}, cfg); delete BASE.editors; delete BASE.editorsDefault; delete BASE.images;
    PICKS = saved ? saved.picks : (cfg.editors && typeof cfg.editors === "object" ? cfg.editors : {}); DEFON = saved ? !!saved.defOn : !!cfg.editorsDefault;
    Object.defineProperty(SITE, "editors", { get:() => PICKS, set:() => {}, configurable:true }); S.editors = true;
    build(); try{ edRender(); }catch(_){}
  })();
})(); }
