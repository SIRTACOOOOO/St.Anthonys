/* Article link compressor (runs entirely in the browser; no server, no database, no outside service).
 * Idea borrowed from ha.mr: drop the parts of a link that can be guessed, and spend bits only on what is left.
 *   1. Scheme (https / http) and a leading "www." cost one bit each.
 *   2. Host: a built-in list of known Catholic sites costs one byte; anything else is spelled out.
 *   3. The rest of the link is written with a fixed Huffman code tuned for slugs, with common words as single symbols.
 * The result is base64url text, used after "#articles:z=".
 * IMPORTANT: this format is permanent. Old shared links depend on ZHOSTS, ZWORDS and ZFREQ staying exactly as they are.
 * To add a site or word, ADD TO THE END of ZHOSTS / ZWORDS only (never reorder or remove), and never change ZFREQ. */
const ZHOSTS = ["abundantlyyours.org", "afc.org", "aleteia.org", "almondrodtoys.com", "americamagazine.org", "app.ascensionpress.com", "aquinas.cc", "aquinasandmore.com", "ascensionpress.com", "avemariapress.com", "beaheart.com", "bible.helloao.org", "bible.usccb.org", "biblegateway.com", "biblia.clerus.va", "blackmonkrosaries.com", "calledtocommunion.com", "carmelites.net", "catholic-hierarchy.org", "catholic-resources.org", "catholic.com", "catholic.org", "catholicbible.org", "catholicbookpublishing.com", "catholicbrain.com", "catholicbridge.com", "catholiccharitiesusa.org", "catholiccompany.com", "catholicculture.org", "catholicdoors.com", "catholiceducation.org", "catholicexchange.com", "catholicextension.org", "catholicfaithstore.com", "catholicfamilycatalog.com", "catholicfamilycrate.com", "catholicgentleman.com", "catholicgiftsandmore.com", "catholicicing.com", "catholicnews.com", "catholicnewsagency.com", "catholicradio.com", "catholicsaintmedals.com", "catholicsaints.info", "catholicshop.com", "catholicsupply.com", "catholictothemax.com", "catholicvote.org", "catholicworldreport.com", "ccel.org", "chnetwork.org", "congregationforclergy.va", "cpbjr.github.io", "crisismagazine.com", "crs.org", "cuf.org", "divineoffice.org", "divinumofficium.com", "drbo.org", "dynamiccatholic.com", "ewtn.com", "ewtnnews.com", "ewtnreligiouscatalogue.com", "fisheaters.com", "focus.org", "formed.org", "franciscanmedia.org", "fssp.org", "ghirelli.com", "gloriapatri.com", "gloryandshine.com", "guadaluperoastery.com", "gutenberg.org", "hallow.com", "hardcorecatholics.com", "holyheroes.com", "houseofjoppa.com", "ibreviary.com", "ignatius.com", "institute-christ-king.org", "joe-antognini.github.io", "justloveprints.com", "keepthefaith.org", "kofc.org", "latinmass.com", "latinmassdir.org", "lighthousecatholicmedia.org", "liguori.org", "lilyandlamb.com", "littlerockscripture.org", "littleroseshop.com", "marian.org", "marianland.com", "masstimes.org", "miracolieucaristici.org", "monksofadoration.org", "musicasacra.com", "mycatholicstore.com", "mysticmonkcoffee.com", "nationalshrineshops.com", "ncregister.com", "ncronline.org", "newadvent.org", "ocp.org", "op.org", "opusdei.org", "osb.org", "osv.com", "osvnews.com", "papalencyclicals.net", "pauline.org", "peonyandjune.com", "pillarcatholic.com", "pintswithaquinas.com", "praymorenovenas.com", "proudcatholiccompany.com", "reverentcatholicmass.com", "romancatholicgear.com", "rosarycenter.org", "ruggedrosaries.com", "sacredspace.ie", "saints.sqpn.com", "scborromeo.org", "scripturecatholic.com", "sevenweekscoffee.com", "shop.catholic.com", "shop.fullycatholic.com", "sockreligious.com", "sophiainstitute.com", "store.catholicgentleman.com", "stores.odbgifts.com", "strangenotions.com", "tanbooks.com", "thecatholicthing.org", "thedivinemercy.org", "thedouayrheims.com", "thomisticinstitute.org", "universalis.com", "usccb.org", "vatican.va", "vaticanmuseums.va", "vaticannews.va", "vocationnetwork.org", "wdtprs.com", "wherepeteris.com", "wordonfire.org", "youtube.com"];
const ZWORDS = ["catholic", "church", "pope", "francis", "leo", "mass", "saint", "prayer", "bishop", "vatican", "holy", "jesus", "christ", "faith", "news", "article", "articles", "blog", "the", "and", "of", "to", "in", "for", "with", "world", "year", "how", "why", "what", "why-", "video", "podcast", "2025", "2026", "2027", "2024", "index", "html", "htm", "php", "feed", "posts", "post", "category", "story", "stories", "mary", "rosary", "liturgy", "catechism", "gospel", "scripture", "family", "life", "love", "god", "lord", "priest", "parish", "diocese", "cardinal", "council", "pro-life", "abortion", "synod", "latin"];
const zpack = (() => {
  const CH = "etaoinshrdlcumwfgypbvkjxqz0123456789-/._%?=&~:+,;@!*'()$ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const FREQ = "127 91 82 75 70 67 63 61 60 43 40 28 28 24 24 22 20 20 19 15 10 8 2 2 1 1 1 30 20 20 20 20 20 20 20 20 20 20 200 260 40 30 6 3 4 3 3 2 2 2 2 2 2 2 2 2 2 2 2 2 2 3 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2".split(" ").map(Number);
  /* symbols: 0..CH.length-1 chars, then words, then ESC, then END */
  const nCh = CH.length, nW = ZWORDS.length, ESC = nCh + nW, END = ESC + 1, N = END + 1;
  const freq = []; for(let i = 0; i < nCh; i++) freq.push(FREQ[i] || 2);
  for(let i = 0; i < nW; i++) freq.push(ZWORDS[i].length > 4 ? 14 : 9);
  freq.push(3); freq.push(6);
  /* deterministic Huffman tree */
  let nodes = []; for(let i = 0; i < N; i++) nodes.push({ f: freq[i], id: i, s: i });
  let uid = N;
  while(nodes.length > 1){
    nodes.sort((a, b) => a.f - b.f || a.id - b.id);
    const a = nodes.shift(), b = nodes.shift();
    nodes.push({ f: a.f + b.f, id: uid++, l: a, r: b });
  }
  const code = new Array(N), root = nodes[0];
  (function walk(n, c){ if(n.s !== undefined){ code[n.s] = c || "0"; return; } walk(n.l, c + "0"); walk(n.r, c + "1"); })(root, "");
  const wordOrder = ZWORDS.map((w, i) => [w, nCh + i]).sort((a, b) => b[0].length - a[0].length);
  const toBytes = (s) => Array.from(new TextEncoder().encode(s));
  function encText(s){
    let bits = "", i = 0;
    while(i < s.length){
      let hit = null;
      for(const [w, sym] of wordOrder){ if(s.startsWith(w, i)){ hit = [w, sym]; break; } }
      if(hit){ bits += code[hit[1]]; i += hit[0].length; continue; }
      const ci = CH.indexOf(s[i]);
      if(ci >= 0){ bits += code[ci]; i++; continue; }
      const cp = String.fromCodePoint(s.codePointAt(i)); i += cp.length;
      toBytes(cp).forEach((by) => { bits += code[ESC] + by.toString(2).padStart(8, "0"); });
    }
    return bits + code[END];
  }
  function decText(bits, pos){
    const out = []; let n = root, bytes = [];
    const flush = () => { if(bytes.length){ out.push(new TextDecoder().decode(new Uint8Array(bytes))); bytes = []; } };
    for(;;){
      if(pos >= bits.length) return null;
      n = bits[pos++] === "0" ? n.l : n.r;
      if(!n) return null;
      if(n.s === undefined) continue;
      const s = n.s; n = root;
      if(s === END){ flush(); return [out.join(""), pos]; }
      if(s === ESC){ if(pos + 8 > bits.length) return null; bytes.push(parseInt(bits.slice(pos, pos + 8), 2)); pos += 8; continue; }
      flush(); out.push(s < nCh ? CH[s] : ZWORDS[s - nCh]);
    }
  }
  const b64u = (bytes) => { let s = ""; for(const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64u = (t) => { const s = atob(t.replace(/-/g, "+").replace(/_/g, "/")); const a = []; for(let i = 0; i < s.length; i++) a.push(s.charCodeAt(i)); return a; };
  function pack(url){
    const m = /^(https?):\/\/(www\.)?([^\/?#]+)([^#]*)$/i.exec(String(url || "").trim());
    if(!m) return null;
    const https = m[1].toLowerCase() === "https", www = !!m[2], host = m[3].toLowerCase();
    let rest = m[4] || ""; if(rest[0] === "/") rest = rest.slice(1);
    let bits = (https ? "1" : "0") + (www ? "1" : "0");
    const hi = ZHOSTS.indexOf(host);
    bits += hi >= 0 ? "1" + hi.toString(2).padStart(8, "0") : "0" + encText(host);
    bits += encText(rest);
    while(bits.length % 8) bits += "0";
    const bytes = []; for(let i = 0; i < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
    return b64u(bytes);
  }
  function unpack(t){
    try{
      const bytes = unb64u(t); let bits = ""; bytes.forEach((b) => { bits += b.toString(2).padStart(8, "0"); });
      let pos = 0; const https = bits[pos++] === "1", www = bits[pos++] === "1"; let host;
      if(bits[pos++] === "1"){ host = ZHOSTS[parseInt(bits.slice(pos, pos + 8), 2)]; pos += 8; if(!host) return null; }
      else { const r = decText(bits, pos); if(!r) return null; host = r[0]; pos = r[1]; }
      const r2 = decText(bits, pos); if(!r2) return null;
      return (https ? "https://" : "http://") + (www ? "www." : "") + host + "/" + r2[0];
    }catch(e){ return null; }
  }
  return { pack, unpack };
})();
