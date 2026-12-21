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
if(typeof module !== "undefined" && module.exports) module.exports = { parseLibrary };
