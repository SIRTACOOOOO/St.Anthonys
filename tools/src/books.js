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
  const items = [], panels = []; let section = "Miracles"; const seen = new Set(); const A = /<a\s[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for(const raw of h.split("\n")){
    if(!raw.trim()) continue; const links = []; let m; A.lastIndex = 0; while((m = A.exec(raw))) links.push({ href:m[1], text:dec(m[2].replace(/<[^>]+>/g, " ")) });
    const rest = dec(raw.replace(A, " ").replace(/<[^>]+>/g, " "));
    const sch = links.filter((l) => /scheda[a-z_]*\.html/i.test(l.href));
    if(sch.length){ sch.forEach((l) => { let u; try{ u = new URL(l.href.replace(/&amp;/g, "&"), base).href; }catch(e){ return; } if(seen.has(u) || !l.text) return; seen.add(u); items.push({ t:l.text, u, s:section }); }); continue; }
    links.forEach((l) => { if(/panel|pannell/i.test(l.text) || /panel/i.test(l.href)){ try{ panels.push({ t:l.text, u:new URL(l.href, base).href }); }catch(e){} } });
    if(!links.length && rest.length >= 3 && rest.length <= 70 && /[A-Za-z]/.test(rest) && !/[.!?:]$/.test(rest)) section = rest;
  }
  return { items, panels };
}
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
if(typeof module !== "undefined" && module.exports) module.exports = { customsIndexLinks, parseLibrary, parseSanctoral, parseMiracles, parseCustoms };
