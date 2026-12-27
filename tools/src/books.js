/* FishEaters Catholic Library parser — shared by the website (inlined) and tools/fetch-data.js (require). Pure string code, no DOM. */
function parseLibrary(html, base){
  base = base || "https://www.fisheaters.com/";
  const abs = (h) => { try{ return new URL(h.replace(/&amp;/g, "&"), base).href; }catch(e){ return ""; } };
  const dec = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "’").replace(/&ldquo;|&rdquo;/g, "“").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
  let h = String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, "");
  const bi = h.search(/<body/i); if(bi >= 0) h = h.slice(bi);
  h = h.replace(/<\s*(br|hr|\/p|\/div|\/tr|\/li|\/h[1-6]|\/td|\/th|\/table|\/center|p|div|tr|li|h[1-6]|td|th)\b[^>]*>/gi, "\n");
  const out = []; let section = "Library"; const seen = new Set();
  const A = /<a\s[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for(const raw of h.split("\n")){
    if(!raw.trim()) continue;
    const links = []; let m; A.lastIndex = 0; while((m = A.exec(raw))) links.push({ href:m[1], text:dec(m[2].replace(/<[^>]+>/g, " ")) });
    const rest = dec(raw.replace(A, " ").replace(/<[^>]+>/g, " "));
    const good = links.filter((l) => /\.(pdf|mp3|epub|mobi|docx?|txt|zip)(\?|#|$)/i.test(l.href) || (/sheen|radio|audio/i.test(l.href + " " + l.text) && /\.html?$/i.test(l.href) && !/^#/.test(l.href)));
    if(good.length){
      good.forEach((l) => { const u = abs(l.href); if(!u || seen.has(u)) return; seen.add(u); const t = l.text && l.text.length > 1 ? l.text : decodeURIComponent((u.split("/").pop() || "").replace(/\.\w+$/, "")).replace(/[-_]+/g, " ");
        out.push({ t, u, s:section, n:good.length === 1 ? rest.slice(0, 160) : "", k:(u.match(/\.(\w{2,4})(?:[?#]|$)/) || [])[1] ? u.match(/\.(\w{2,4})(?:[?#]|$)/)[1].toLowerCase() : "" }); });
    } else if(!links.length && rest.length >= 4 && rest.length <= 90 && /[A-Za-z]/.test(rest) && !/[.!?]$/.test(rest) && !/^(home|index|search|menu|page|top|next|previous|back)\b/i.test(rest) && !/copyright|all rights|skip to|©/i.test(rest)){
      section = rest;
    }
  }
  return out;
}
function parseMiracles(html, base){
  base = base || "https://www.miracolieucaristici.org/en/Liste/list.html";
  const dec = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
  let h = String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, "");
  h = h.replace(/<\s*(br|hr|\/p|\/div|\/tr|\/li|\/h[1-6]|\/td|\/th|\/table|p|div|tr|li|h[1-6]|td|th)\b[^>]*>/gi, "\n");
  const A = /<a\s[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const yearOf = (s) => { const m = String(s).match(/\b(1[0-9]{3}|20[0-2][0-9]|[7-9][0-9]{2})\b(?!\s*(?:km|m\b))/) || String(s).match(/\b(\d{1,2})(?:st|nd|rd|th)\s+century\b/i); if(!m) return ""; return /century/i.test(m[0]) ? m[0].replace(/\s+/g, " ") : m[1]; };
  const catOf = (sec) => /communion/i.test(sec) ? "Prodigious Communions" : /saint/i.test(sec) ? "Saints" : /madonna|mary|marian/i.test(sec) ? "Marian" : "Miracles by country";
  const pass = (strict) => {
    const items = [], panels = [], seen = new Set(); let section = "Miracles";
    for(const raw of h.split("\n")){
      if(!raw.trim()) continue; const links = []; let m; A.lastIndex = 0; while((m = A.exec(raw))) links.push({ href:m[1], text:dec(m[2].replace(/<[^>]+>/g, " ")) });
      const rest = dec(raw.replace(A, " ").replace(/<[^>]+>/g, " "));
      const sch = links.filter((l) => strict ? /scheda[a-z0-9_]*\.html/i.test(l.href) : (() => { let a; try{ a = new URL(l.href.replace(/&amp;/g, "&"), base).href; }catch(e){ return false; } return /\.html?(\?|#|$)/i.test(a) && a.indexOf("miracolieucaristici.org") > -1 && !/\/(list|galleria|index|home|contatti|contact|credits|privacy|mostra|exhibition|login)[a-z_]*\.html?/i.test(a) && /\/en\//i.test(a); })() && l.text.length >= 3 && l.text.length <= 90 && !/^(home|menu|english|italiano|next|back|top|click|more|read|contact|credits)\b/i.test(l.text));
      if(sch.length){ sch.forEach((l) => { let u; try{ u = new URL(l.href.replace(/&amp;/g, "&"), base).href; }catch(e){ return; } if(seen.has(u) || !l.text) return; seen.add(u); const y = yearOf(l.text + " " + rest); const it = { t:l.text, u, s:section, c:catOf(section) }; if(y) it.y = y; items.push(it); }); continue; }
      links.forEach((l) => { if(/panel|pannell/i.test(l.text) || /panel/i.test(l.href)){ try{ panels.push({ t:l.text, u:new URL(l.href, base).href }); }catch(e){} } });
      if(!links.length && rest.length >= 3 && rest.length <= 70 && /[A-Za-z]/.test(rest) && !/[.!?:]$/.test(rest)) section = rest;
    }
    return { items, panels };
  };
  let r = pass(true); r.mode = "scheda";
  if(r.items.length < 20){ const f = pass(false); if(f.items.length > r.items.length){ f.mode = "fallback"; r = f; } }
  return r;
}
// Poster gallery (pages like galleria.html?wh=italia): category links and picture links, as ORIGINAL urls (pictures themselves are never copied)
function parseGallery(html, base){
  const dec = (s) => String(s || "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
  const abs = (u) => { try{ return new URL(String(u).trim().replace(/&amp;/g, "&"), base).href; }catch(e){ return ""; } };
  const isImg = (u) => /\.(jpe?g|png|webp)(\?|$)/i.test(u) && !/\/css\/|icon|logo|sprite|arrow|bullet|button|earth\.gif/i.test(u);
  const cats = [], seenC = new Set(), imgs = [], seen = new Set();
  let m; const ra = /<a\s[^>]*href\s*=\s*["']([^"']*wh=([^"'&#]+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  while((m = ra.exec(html))){ const t = dec(m[3].replace(/<[^>]+>/g, " ")); const slug = decodeURIComponent(m[2]); if(t && !seenC.has(slug)){ seenC.add(slug); cats.push({ slug, label:t }); } }
  const add = (th, full, cap) => { th = abs(th); full = abs(full || th); if(!th || !isImg(th) || seen.has(full)) return; seen.add(full); imgs.push({ th, full:isImg(full) ? full : th, cap:dec(cap) }); };
  const ri = /<img\s[^>]*>/gi; while((m = ri.exec(html))){ const tag = m[0]; const g = (n) => { const x = tag.match(new RegExp("\\b" + n + "\\s*=\\s*[\"']([^\"']*)[\"']", "i")); return x ? x[1] : ""; }; const src = g("data-src") || g("data-original") || g("src"); const before = html.slice(Math.max(0, m.index - 300), m.index); const hr = (before.match(/<a\s[^>]*href\s*=\s*["']([^"']+)["'][^>]*>(?![\s\S]*<\/a>)/i) || [])[1] || ""; add(src, g("data-full") || g("data-large") || (isImg(abs(hr)) ? hr : src), g("alt") || g("title")); }
  const rl = /<a\s[^>]*href\s*=\s*["']([^"']+\.(?:jpe?g|png|webp)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi; while((m = rl.exec(html))) add(m[1], m[1], m[2].replace(/<[^>]+>/g, " "));
  return { cats, imgs };
}
// mycatholic.life/saints/ : the A-Z directory. Bold entries have a full reflection (and usually audio); regular entries a short biography.
function parseMlSaints(html, base){
  base = base || "https://mycatholic.life/saints/";
  const dec = (s) => String(s).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;|&#39;|&rsquo;/g, "’").replace(/&#8211;|&ndash;/g, "–").replace(/&[a-z]+;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();
  const out = [], seen = new Set(); const re = /<a\s[^>]*href\s*=\s*["']([^"'#]+(?:#[^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi; let m;
  while((m = re.exec(html))){
    let u; try{ u = new URL(m[1].replace(/&amp;/g, "&"), base).href; }catch(e){ continue; }
    if(!/^https:\/\/mycatholic\.life\/saints\//i.test(u)) continue; const path = u.replace(/^https:\/\/mycatholic\.life/i, "");
    if(/^\/saints\/?(#.*)?$/i.test(path) || /\/saints\/(chronological|national|calendar|through)/i.test(path)) continue;
    const name = dec(m[2]); if(name.length < 3 || name.length > 90 || /^(saints? a.z|liturgical calendar|through the centuries|national calendars|return|back|top|read more|share)/i.test(name)) continue;
    const before = html.slice(Math.max(0, m.index - 40), m.index + 5), full = /\/saints\/saints-of-the-liturgical-year\//i.test(u) || /<(strong|b)\b[^>]*>\s*$/i.test(before);
    const k = name.toLowerCase() + "|" + u; if(seen.has(k)) continue; seen.add(k); out.push({ name, u, full });
  }
  return out;
}
// ---- FishEaters saints database helpers ----
const FE_MON = ["January","February","March","April","May","June","July","August","September","October","November","December"];
function mdKeyOf(str){ const M3 = FE_MON.map((m) => m.slice(0, 3).toLowerCase()); str = String(str || "");
  let m = str.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/i); if(m) return (M3.indexOf(m[1].toLowerCase()) + 1) * 100 + +m[2];
  m = str.match(/\b(\d{1,2})\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i); return m ? (M3.indexOf(m[2].toLowerCase()) + 1) * 100 + +m[1] : 0; }
const FE_ROLE = new Set("st sts ss saint saints martyr martyrs protomartyr first virgin virgins bishop bishops doctor doctors pope confessor confessors abbot abbott abbess king queen emperor empress hermit monk nun missionary priest deacon apostle apostles evangelist widow religious founder memorial optional solemnity feast great holy blessed bl of the and church com cl".split(" "));
const saintCore = (name) => String(name).toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !FE_ROLE.has(w));
// sanctoral.html: two table rows per entry (day + name; then rank, colour, Mass introit)
function parseSanctoralFull(html){
  const txt = (x) => x.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&#8217;/g, "’").replace(/&[a-z]+;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();
  const MRE = new RegExp("^(" + FE_MON.join("|") + ")\\b", "i"); const out = []; let mon = 0, cur = null;
  (String(html).match(/<tr[\s\S]*?<\/tr>/gi) || []).forEach((tr) => {
    const tds = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(txt).filter((x) => x !== ""); if(!tds.length) return; const j = tds.join(" | ");
    if(MRE.test(j) && !/^\d/.test(tds[0]) && j.length < 140){ mon = FE_MON.findIndex((m) => new RegExp("^" + m, "i").test(j)) + 1; cur = null; return; }
    const d = tds[0].match(/^(\d{1,2})\.?$/);
    if(d && tds[1] && mon){ cur = { date:FE_MON[mon - 1].slice(0, 3) + " " + d[1], key:mon * 100 + +d[1], name:tds[1].replace(/\s*\/\s*/g, " / ").trim(), rank:"", color:"", mass:"" }; out.push(cur); return; }
    if(cur && !cur.rank && !cur.color && !cur.mass){ tds.forEach((c) => c.split(/\s*\|\s*/).forEach((x) => { x = x.replace(/^\/\s*/, "").trim(); if(/^(\d\s*cl|com|vigil|simple|double|semi)/i.test(x)) cur.rank = cur.rank || x; else if(/^(white|red|green|violet|purple|black|rose|gold)/i.test(x)) cur.color = cur.color || x; else if(/missa|mass|introit/i.test(x)) cur.mass = cur.mass || x.replace(/^missa\s*/i, "Missa "); })); }
  });
  return out.filter((e) => e.name.length > 2 && e.name.length < 200);
}
// "Symbols: …  Relics: …  Feast: …  Patronage: …" fields from a block of text
function factFields(t){
  const f = {}; const re = /\b(Symbols?|Depiction|Relics?|Feasts?|Patronage|Patron of|Patron|Also known as|Invoked(?: against| for)?)\s*:\s*([\s\S]*?)(?=\s+(?:Symbols?|Depiction|Relics?|Feasts?|Patronage|Patron of|Patron|Also known as|German name|Italian name|French name|Spanish name|Latin name|Biography|Golden Legend|Novena)\s*:|\s+(?:Biography|Golden Legend|Novena to)\b|$)/gi; let m;
  while((m = re.exec(t))){ const k = m[1].toLowerCase().replace(/s$/, "").replace(/^patron( of)?$/, "patronage").replace(/^invoked.*/, "invoked").replace(/^depiction$/, "symbol").replace(/^also known as/, "aka"); const v = m[2].replace(/\s+/g, " ").trim().replace(/[;,\s]+$/, ""); if(v && v.length < 400 && !f[k]) f[k] = v; }
  return f;
}
// lists.html (apostles: one table row each) and 14holyhelpers.html (a bold "St. George April 23" heading, then labelled fields)
function parseFacts(html){
  const txt = (x) => x.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&#8217;/g, "’").replace(/&[a-z]+;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();
  const out = [];
  (String(html).match(/<tr[\s\S]*?<\/tr>/gi) || []).forEach((tr) => { const tds = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(txt).filter(Boolean); if(tds.length < 2 || tds[0].length > 60) return; const f = factFields(tds.slice(1).join(" ")); if(Object.keys(f).length) out.push(Object.assign({ name:tds[0] }, f)); });
  const re = /<(b|strong|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi; const heads = []; let m;
  while((m = re.exec(html))){ const t = txt(m[2]); if(/^(St\.|Sts?\.|Saint|Blessed|Bl\.|Pope St|SS\.)/i.test(t) && t.length < 90 && mdKeyOf(t)) heads.push({ t, at:m.index, end:re.lastIndex }); }
  heads.forEach((h, i) => { const block = txt(String(html).slice(h.end, i + 1 < heads.length ? heads[i + 1].at : h.end + 3500)); const f = factFields(block); if(Object.keys(f).length){ const name = h.t.replace(/\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}.*$/i, "").trim(); out.push(Object.assign({ name, date:h.t.slice(name.length).trim() }, f)); } });

  // cells that hold a whole entry, lines separated by <br> (14holyhelpers.html): "St. Barbara<br>December 4<br>Patronage: …<br>Depiction: …"
  (String(html).match(/<td[\s\S]*?<\/td>/gi) || []).forEach((td) => { if(!/Patronage\s*:/i.test(td)) return; const lines = td.replace(/<\/?td[^>]*>/gi, "").split(/<br\s*\/?>/i).map(txt).filter(Boolean); if(lines.length < 3 || !/^(St\.|Sts?\.|Saint|Blessed|Bl\.)/i.test(lines[0]) || lines[0].length > 70) return;
    const f = factFields(lines.slice(1).join(" ")); if(!f.patronage && !f.symbol) return; out.push(Object.assign({ name:lines[0], date:mdKeyOf(lines[1]) ? lines[1] : "" }, f)); });
  return out;
}
// one saint's own page: just the short labelled facts (never the text of the page)
function parseFactsPage(html){ const t = String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<\/(p|div|li|tr|h\d)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&#8217;/g, "’").replace(/&[a-z]+;|&#\d+;/g, " "); const out = {}; t.split("\n").forEach((ln) => { ln = ln.replace(/\s+/g, " ").trim(); if(ln.length > 600) return; const f = factFields(ln); Object.keys(f).forEach((k) => { if(!out[k]) out[k] = f[k]; }); }); return out; }
function parseSanctoral(html){
  const MON = ["January","February","March","April","May","June","July","August","September","October","November","December"], M3 = MON.map((m) => m.slice(0, 3).toLowerCase());
  const txt = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&#8217;/g, "’").replace(/&[a-z]+;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();
  const MRE = new RegExp("^(" + MON.join("|") + ")\\b", "i"), RANK = /^(cl\b|white|red|green|violet|purple|black|rose|\d\s*(cl|class)|com\.?|comm\.?|vigil|sunday|simple|double|semi)/i;
  const out = [], seen = new Set(); let mon = "";
  const add = (d, m, name) => { name = String(name).replace(/\s*\/\s*/g, " / ").replace(/\s+/g, " ").trim().replace(/^[:\-–\s]+/, ""); if(name.length < 3 || name.length > 140 || RANK.test(name)) return; const date = (m ? m + " " : "") + d; const k = date + "|" + name.toLowerCase(); if(seen.has(k)) return; seen.add(k); out.push({ name, date, href:"" }); };
  const DAT = /^(\d{1,2})(?:\s*([A-Za-z]{3,9})\.?)?\s*[:.]?$/;
  const dm = (d, w) => { const x = w ? M3.indexOf(String(w).slice(0, 3).toLowerCase()) : -1; return x >= 0 ? MON[x].slice(0, 3) : (w ? "" : mon); };
  (String(html).match(/<tr[\s\S]*?<\/tr>/gi) || []).forEach((tr) => {
    const tds = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(txt).filter((x) => x !== ""); if(!tds.length || tds.length > 6) return;
    const j = tds.join(" "); if(MRE.test(j) && !/^\d/.test(tds[0]) && j.length < 140){ mon = j.match(MRE)[1].slice(0, 3); return; }
    const m = tds[0].match(DAT); if(m && tds[1] && (!m[2] || dm(m[1], m[2]))) add(m[1], dm(m[1], m[2]), tds[1]);
  });
  if(out.length < 25){
    mon = ""; const lines = String(html).replace(/<\/(tr|p|div|li|h\d)>|<br\s*\/?>/gi, "\n").replace(/<\/t[dh]>/gi, " | ").split("\n").map(txt).filter(Boolean);
    lines.forEach((ln) => { if(MRE.test(ln) && ln.length < 140 && !/^\d/.test(ln)){ mon = ln.match(MRE)[1].slice(0, 3); return; }
      const m = ln.replace(/^\|\s*/, "").match(/^(\d{1,2})(?:\s+([A-Za-z]{3,9}))?\.?\s*[:|\-–]?\s*\|?\s*(.+)$/); if(m && /^[A-Za-z]/.test(m[3]) && (!m[2] || dm(m[1], m[2]))) add(m[1], dm(m[1], m[2]), m[3].split("|")[0]); });
  }
  return out;
}
/* FishEaters customs.html: rows linking to per-feast pages. Regex based so it runs in Node (GitHub Action) and in the browser. */
function parseCustoms(html, base){
  const txt = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&#8217;/g, "’").replace(/&[a-z]+;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();
  const KEEP = /(St\.|Ss\.|Sts\.|Saint|Feast|Our Lady|Blessed|Dedication|Assumption|Nativity|Annunciation|Purification|Immaculate|Visitation|Transfiguration|Holy Name|Epiphany|Candlemas)/i;
  const FEASTPG = /\/customs[a-z]+\d+\.html$/i; // per-feast pages such as customschristmas3.html (St. Stephen)
  const out = [], seen = new Set();
  (String(html).match(/<tr[\s\S]*?<\/tr>/gi) || []).forEach((tr) => {
    const m = tr.match(/<a\s[^>]*href=["']([^"'#?]+\.html)["'][^>]*>([\s\S]*?)<\/a>/i); if(!m) return;
    const name = txt(m[2]); if(!name || name.length > 90) return;
    let href; try{ href = new URL(m[1], base).href; }catch(e){ return; } if(!KEEP.test(name) && !FEASTPG.test(href)) return; if(seen.has(href)) return; seen.add(href);
    out.push({ name, href, date:txt(tr).replace(name, "").trim().slice(0, 40) });
  });
  (String(html).match(/<a\s[^>]*href=["'][^"'#?]+\.html["'][^>]*>[\s\S]*?<\/a>/gi) || []).forEach((a) => { // links outside tables (season pages)
    const m = a.match(/href=["']([^"'#?]+\.html)["'][^>]*>([\s\S]*?)<\/a>/i); if(!m) return; const name = txt(m[2]); if(!name || name.length > 90) return;
    let href; try{ href = new URL(m[1], base).href; }catch(e){ return; } if(!KEEP.test(name) && !FEASTPG.test(href)) return; if(seen.has(href)) return; seen.add(href); out.push({ name, href, date:"" });
  });
  return out;
}
const customsIndexLinks = (html, base) => { const s = new Set(); (String(html).match(/href=["']([^"'#?]*customs[a-z]*\.html)["']/gi) || []).forEach((h) => { try{ s.add(new URL(h.slice(6, -1), base).href); }catch(e){} }); return [...s]; };
/* Long catechism pages (Trent, Pius X, Compendium) → { sections:[{h, t}] }. Works on a whole HTML page or plain text. */
function parseCatDoc(raw){
  let t = String(raw || "");
  const body = t.match(/<body[^>]*>([\s\S]*)<\/body>/i); if(body) t = body[1];
  t = t.replace(/<(script|style|nav|header|footer|form|noscript)[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|h[1-6]|li|tr|table|blockquote|pre|section|article)>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;|&#34;/g, '"').replace(/&#0?39;|&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n[ \t]+/g, "\n");
  let blocks = t.split(/\n{2,}/).map((b) => b.replace(/\n/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  /* hard-wrapped plain text has no blank lines between paragraphs: treat each line as a block instead */
  if(blocks.length < 40 && t.length > 20000) blocks = t.split("\n").map((b) => b.replace(/\s+/g, " ").trim()).filter(Boolean);
  const isH = (b) => b.length <= 90 && b.length >= 4 && !/[.?!:;,"”)]$/.test(b) && /^[A-Z0-9“"(]/.test(b) && !/^\d+\.?\s*Q\./.test(b) && !/^(Q|A)\./.test(b);
  const nh = blocks.filter(isH).length; const secs = [];
  if(nh > blocks.length * 0.3 || nh < 3){
    let cur = null, n = 0; blocks.forEach((b) => { if(!cur || cur.t.length > 7000){ n++; cur = { h:"Section " + n, t:"" }; secs.push(cur); } cur.t += (cur.t ? "\n\n" : "") + b; });
  } else {
    let cur = { h:"Introduction", t:"" }; secs.push(cur);
    blocks.forEach((b) => { if(isH(b) && cur.t.length > 0){ cur = { h:b, t:"" }; secs.push(cur); } else if(isH(b)){ cur.h = cur.h === "Introduction" ? b : cur.h + " — " + b; } else cur.t += (cur.t ? "\n\n" : "") + b; });
  }
  return { sections: secs.filter((x) => x.t.length > 30) };
}
/* iCalendar feed → { days: { "YYYY-MM-DD": [{ t, d }] } } (Byzantine church-year feed) */
function parseIcs(raw){
  const lines = String(raw || "").replace(/\r/g, "").replace(/\n[ \t]/g, "").split("\n"); const days = {}; let ev = null, n = 0;
  const un = (v) => String(v || "").replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
  lines.forEach((ln) => {
    if(ln === "BEGIN:VEVENT") ev = {}; else if(ln === "END:VEVENT"){ if(ev && ev.date && ev.t){ (days[ev.date] = days[ev.date] || []).push({ t:ev.t, d:ev.d || "" }); n++; } ev = null; }
    else if(ev){ const i = ln.indexOf(":"); if(i < 0) return; const k = ln.slice(0, i).split(";")[0].toUpperCase(), v = ln.slice(i + 1);
      if(k === "DTSTART"){ const m = v.match(/^(\d{4})(\d{2})(\d{2})/); if(m) ev.date = m[1] + "-" + m[2] + "-" + m[3]; } else if(k === "SUMMARY") ev.t = un(v); else if(k === "DESCRIPTION") ev.d = un(v); }
  });
  return { days, count:n };
}
if(typeof module !== "undefined" && module.exports) module.exports = { parseIcs, parseCatDoc, customsIndexLinks, parseLibrary, parseSanctoral, parseMiracles, parseGallery, parseMlSaints, parseSanctoralFull, parseFacts, parseFactsPage, mdKeyOf, saintCore, parseCustoms };
