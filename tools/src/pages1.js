/* ===================== Bible, Catechism, Prayers ===================== */
const DRB = "https://thedouayrheims.com", HAO = "https://bible.helloao.org/api";
const DRB_SLUGS = "genesis exodus leviticus numbers deuteronomy josue judges ruth 1-kings 2-kings 3-kings 4-kings 1-paralipomenon 2-paralipomenon 1-esdras 2-esdras tobias judith esther 1-machabees 2-machabees job psalms proverbs ecclesiastes canticle-of-canticles wisdom ecclesiasticus isaie jeremie lamentations baruch ezechiel daniel osee joel amos abdias jonas micheas nahum habacuc sophonias aggeus zacharias malachie prayer-of-manasses 3-esdras 4-esdras matthew mark luke john acts romans 1-corinthians 2-corinthians galatians ephesians philippians colossians 1-thessalonians 2-thessalonians 1-timothy 2-timothy titus philemon hebrews james 1-peter 2-peter 1-john 2-john 3-john jude apocalypse".split(" ");
const titleize = (s) => s.split("-").map((w) => /^\d/.test(w) ? w : (w === "of" ? w : w[0].toUpperCase() + w.slice(1))).join(" ").replace(/^(\d) /, "$1 ");
const DRB_BOOKS = DRB_SLUGS.map((s) => ({ id:s, name:titleize(s) }));
const DRB_ALIAS = { josue:["joshua"], "1-kings":["1samuel","1sam"], "2-kings":["2samuel","2sam"], "3-kings":["1kings"], "4-kings":["2kings"], "1-paralipomenon":["1chronicles"], "2-paralipomenon":["2chronicles"], "1-esdras":["ezra"], "2-esdras":["nehemiah"], tobias:["tobit"], psalms:["psalm"], "canticle-of-canticles":["songofsongs","songofsolomon","canticles","songofsong"], ecclesiasticus:["sirach"], isaie:["isaiah"], jeremie:["jeremiah"], ezechiel:["ezekiel"], osee:["hosea"], abdias:["obadiah"], jonas:["jonah"], micheas:["micah"], habacuc:["habakkuk"], sophonias:["zephaniah"], aggeus:["haggai"], zacharias:["zechariah"], malachie:["malachi","malachias"], "1-machabees":["1maccabees"], "2-machabees":["2maccabees"], apocalypse:["revelation","revelations"] };
const normName = (s) => String(s).toLowerCase().replace(/\bfirst\b|\bi\b(?=\s)/, "1").replace(/\bsecond\b|\bii\b(?=\s)/, "2").replace(/\bthird\b|\biii\b(?=\s)/, "3").replace(/[^a-z0-9]/g, "");
const DRB_LOOKUP = {};
DRB_BOOKS.forEach((b) => { DRB_LOOKUP[normName(b.name)] = b.id; (DRB_ALIAS[b.id] || []).forEach((a) => { if(!DRB_LOOKUP[a]) DRB_LOOKUP[a] = b.id; }); });
const HAO_ALIAS = { psalm:"psalms", songofsong:"songofsolomon", songofsongs:"songofsolomon", canticles:"songofsolomon", revelations:"revelation", ecclesiasticus:"sirach" };
const SINGLE_CH = ["philemon","jude","obadiah","abdias","2john","3john"];
function parseRef(s){
  const m = String(s).trim().match(/^([1-3]?\s*[A-Za-z][A-Za-z.' ]*?)\s+(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?/);
  if(!m) return null;
  const book = m[1].trim(), nb = normName(book);
  if(/^(ccc|catechism|cat)$/.test(nb)) return null;
  let ch = +m[2], v1 = m[3] ? +m[3] : null, v2 = m[4] ? +m[4] : null;
  if(!m[3] && SINGLE_CH.indexOf(nb) >= 0){ const r = String(s).match(/(\d+)(?:\s*[-–]\s*(\d+))?/); v1 = +r[1]; v2 = r[2] ? +r[2] : null; ch = 1; }
  if(!DRB_LOOKUP[nb] && !HAO_ALIAS[nb] && nb.length < 3) return null;
  return { book, nb, ch, v1, v2 };
}
function findHaoBook(books, nb){
  nb = HAO_ALIAS[nb] || nb;
  const n = (b) => [normName(b.name || ""), normName(b.commonName || ""), String(b.id || "").toLowerCase()];
  return books.find((b) => n(b).indexOf(nb) >= 0) || books.find((b) => n(b).some((x) => x && x.indexOf(nb) === 0));
}
const B = { src:"drb", book:"john", ch:1, books:DRB_BOOKS, trans:null, ready:null };
const haoFlat = (c) => c == null ? "" : typeof c === "string" ? c : Array.isArray(c) ? c.map(haoFlat).join("") : typeof c === "object" ? (c.text || (c.content ? haoFlat(c.content) : "")) : "";
async function loadTranslations(){
  if(B.trans) return B.trans;
  try{
    const d = await memo("haotr", () => getJSON(HAO + "/available_translations.json"));
    const CATH = /douay|rheims|(?:^|[^a-z])(?:dra|drv|webc|cpdv|nab\w*)(?:[^a-z]|$)|catholic|vulgate|clementine|challoner|jerusalem|knox|rsv.?ce/i;
    const list = (d.translations || d || []).filter((t) => CATH.test([t.id, t.name, t.englishName, t.shortName].join(" ")) && (/^(en|la)/i.test(t.language || t.languageCode || "") || /english|latin/i.test(t.languageEnglishName || t.languageName || "")));
    B.trans = list.map((t) => ({ id:t.id, name:(t.englishName || t.name || t.id) + " (" + t.id + ")" })).sort((a, b) => a.name.localeCompare(b.name));
  }catch(e){ B.trans = []; }
  return B.trans;
}
async function fillTranslations(){
  const sel = $("bibleTr"); const cur = sel.value || "drb"; const tr = await loadTranslations();
  let h = '<optgroup label="Catholic"><option value="drb">Douay-Rheims (Challoner)</option><option value="nabre">NABRE (read on USCCB)</option></optgroup>';
  if(tr.length) h += '<optgroup label="More Catholic Bibles">' + tr.map((t) => '<option value="hao:' + esc(t.id) + '">' + esc(t.name) + "</option>").join("") + "</optgroup>";
  sel.innerHTML = h; sel.value = [...sel.options].some((o) => o.value === cur) ? cur : "drb";
}
async function haoBooks(tid){ const d = await memo("haob" + tid, () => getJSON(HAO + "/" + tid + "/books.json")); return (d.books || d || []).map((b) => ({ id:b.id, name:b.commonName || b.name || b.id })); }
async function setSource(val){
  if(val === "nabre"){ window.open("https://bible.usccb.org/bible", "_blank", "noopener"); $("bibleTr").value = B.src === "drb" ? "drb" : B.src; return; }
  B.src = val === "drb" ? "drb" : val; const sel = $("bibleBook");
  try{ B.books = val === "drb" ? DRB_BOOKS : await haoBooks(val.slice(4)); }catch(e){ B.books = []; $("bibleOut").innerHTML = '<div class="err">Couldn’t load that translation’s book list. Try another translation.</div>'; }
  sel.innerHTML = B.books.map((b) => '<option value="' + esc(b.id) + '">' + esc(b.name) + "</option>").join("");
  if(!B.books.some((b) => b.id === B.book)) B.book = B.books[0] ? B.books[0].id : "";
  sel.value = B.book;
  $("bibleNote").textContent = val === "drb" ? "The Douay-Rheims uses the older Vulgate book names and Psalm numbers (Psalm 22 here is Psalm 23 in modern Bibles)." : "";
  $("bibleSearch").disabled = val !== "drb"; $("bibleSearch").placeholder = val === "drb" ? "Word or phrase (Douay-Rheims)" : "Keyword search is for the Douay-Rheims";
}
async function haoChapter(tid, bookId, ch){
  const d = await getJSON(HAO + "/" + tid + "/" + encodeURIComponent(bookId) + "/" + ch + ".json"); const verses = [];
  ((d.chapter && d.chapter.content) || d.content || []).forEach((c) => {
    if(c.type === "verse") verses.push({ n:c.number, t:haoFlat(c.content).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim() });
    else if(c.type === "heading" || c.type === "hebrew_subtitle") verses.push({ h:haoFlat(c.content).trim() });
  });
  return verses;
}
/* Douay-Rheims: main source first, then helpers, then a backup copy of the Douay-Rheims 1899 text */
async function localJSON(path){ return memo("loc" + path, () => getJSON(path, { direct:true, ms:8000 })); }
async function drbChapter(bookId, ch){
  try{ const b = await localJSON("data/bible/drb/" + bookId + ".json"); const c = b.chapters && b.chapters[ch - 1]; if(c && c.length) return { verses:c.map((x) => ({ n:x.n, t:cleanText(x.t) })), via:"" }; }catch(e){}
  const url = DRB + "/api/chapter/" + encodeURIComponent(bookId) + "/" + ch;
  try{
    const d = await getJSON(url, { ms:12000 }); const v = (d.verses || []).map((x, i) => ({ n: x.verse != null ? x.verse : (x.number != null ? x.number : i + 1), t:cleanText(x.text || "") }));
    if(v.length) return { verses:v, via:"" };
  }catch(e){}
  try{
    const tr = await loadTranslations(); const dra = tr.find((t) => /douay|rheims|\bdra\b|drv/i.test(t.name + " " + t.id));
    if(dra){
      const books = await haoBooks(dra.id); const names = [DRB_BOOKS.find((b) => b.id === bookId).name].concat(DRB_ALIAS[bookId] || []); let hb = null;
      for(const n of names){ hb = findHaoBook(books, normName(n)); if(hb) break; }
      if(hb){ const v = await haoChapter(dra.id, hb.id, ch); if(v.length) return { verses:v, via:"backup copy (" + dra.name + ")" }; }
    }
  }catch(e){}
  throw new Error("drb unavailable");
}
const SEL = { set:new Set(), last:null, ref:null, txt:{}, tr:"" };
function compress(nums){ const out = []; let a = nums[0], p = nums[0]; for(let i = 1; i <= nums.length; i++){ if(nums[i] === p + 1){ p = nums[i]; continue; } out.push(a === p ? "" + a : a + "-" + p); a = nums[i]; p = nums[i]; } return out.join(","); }
function selBar(n, fns){
  let b = $("selBar"); if(!n){ if(b) b.remove(); return; }
  if(!b){ b = document.createElement("div"); b.id = "selBar"; b.className = "selbar"; document.body.append(b); }
  b.innerHTML = "<span>" + n + " selected</span><button class=\"primary\" id=\"sbShare\">" + ic("share") + " Share</button><button class=\"ghost\" id=\"sbCopy\">" + ic("link") + " Copy link</button><button class=\"ghost\" id=\"sbClr\" aria-label=\"Clear selection\">" + ic("close") + "</button>";
  $("sbShare").onclick = fns.share; $("sbCopy").onclick = fns.copy; $("sbClr").onclick = fns.clear;
}
const pageLink = (hash) => location.origin + location.pathname + (hash ? "#" + hash : "");
async function copyLink(hash){ try{ await navigator.clipboard.writeText(pageLink(hash)); toast("Link copied"); }catch(e){ prompt("Copy this link:", pageLink(hash)); } }
function bibleSelection(){
  const nums = [...SEL.set].sort((a, b) => a - b); if(!nums.length) return null; const r = SEL.ref; const refTxt = r.name + " " + r.ch + ":" + compress(nums);
  const body = nums.length === 1 ? SEL.txt[nums[0]] : nums.map((n) => n + " " + SEL.txt[n]).join(" ");
  const span = nums[0] === nums[nums.length - 1] ? "" + nums[0] : nums[0] + "-" + nums[nums.length - 1];
  return { title:refTxt, text:"“" + body + "” — " + refTxt + " (" + SEL.tr + ")", hash:"bible:" + r.name + " " + r.ch + ":" + span + "|" + r.src };
}
function drawSel(){
  document.querySelectorAll("#bibleOut .verse").forEach((p) => p.classList.toggle("sel", SEL.set.has(+p.dataset.v)));
  selBar(SEL.set.size, { share:() => { const x = bibleSelection(); if(x) share(x.title, x.text, x.hash); }, copy:() => { const x = bibleSelection(); if(x) copyLink(x.hash); }, clear:() => { SEL.set.clear(); drawSel(); } });
}
async function loadChapter(bookId, ch, hl){
  const out = $("bibleOut"); out.innerHTML = '<div class="empty">Loading…</div>'; SEL.set.clear(); selBar(0);
  const book = B.books.find((b) => b.id === bookId), bname = book ? book.name : bookId;
  try{
    let verses = [], via = "";
    if(B.src === "drb"){ const r = await drbChapter(bookId, ch); verses = r.verses; via = r.via; }
    else verses = await haoChapter(B.src.slice(4), bookId, ch);
    if(!verses.length) throw new Error("empty");
    B.book = bookId; B.ch = ch; $("bibleBook").value = bookId; $("bibleCh").value = ch;
    const trName = $("bibleTr").selectedOptions[0] ? $("bibleTr").selectedOptions[0].textContent : "";
    SEL.ref = { name:bname, ch, src:B.src }; SEL.tr = trName.replace(/ \(.*$/, ""); SEL.txt = {};
    let h = '<div class="reader"><h2>' + esc(bname) + " " + ch + '</h2><div class="meta">' + esc(trName) + (via ? " — loaded from " + esc(via) : "") + '</div><p class="meta">Tap verses to select them (hold Shift to select a range), then Share.</p>';
    verses.forEach((v) => {
      if(v.h != null){ if(v.h) h += '<div class="vh">' + esc(v.h) + "</div>"; return; }
      SEL.txt[v.n] = v.t; const on = hl && v.n >= hl[0] && v.n <= hl[1];
      h += '<p class="verse' + (on ? " hl" : "") + '" data-v="' + esc(v.n) + '" tabindex="0"><sup>' + esc(v.n) + "</sup>" + esc(v.t) + "</p>";
    });
    out.innerHTML = h + '<p class="row"><button class="ghost" id="shCh">' + ic("share") + " Share this chapter</button></p></div>";
    out.querySelectorAll(".verse").forEach((p) => { const tog = (e) => {
      if(window.getSelection && String(window.getSelection()).length > 1 && e.type === "click") return; const n = +p.dataset.v;
      if(e.shiftKey && SEL.last){ const a = Math.min(SEL.last, n), z = Math.max(SEL.last, n); for(let i = a; i <= z; i++) if(SEL.txt[i] != null) SEL.set.add(i); }
      else if(SEL.set.has(n)) SEL.set.delete(n); else { SEL.set.add(n); SEL.last = n; }
      drawSel(); };
      p.onclick = tog; p.onkeydown = (e) => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); tog(e); } }; });
    $("shCh").onclick = () => share(bname + " " + ch, bname + " " + ch + " (" + SEL.tr + ")", "bible:" + bname + " " + ch + (B.src === "drb" ? "" : "|" + B.src));
    $("bibleNav").hidden = false; const first = out.querySelector(".hl"); if(first) first.scrollIntoView({ block:"center" });
    return true;
  }catch(e){
    out.innerHTML = '<div class="err">Couldn’t load ' + esc(bname) + " " + esc(ch) + '. The Bible source may be unreachable right now, or that chapter doesn’t exist. <div class="row" style="margin-top:8px"><button class="ghost" id="bibleRetry">' + ic("refresh") + ' Try again</button><button class="ghost" id="bibleOther">Try another translation</button><a class="ghost" href="https://www.drbo.org/" target="_blank" rel="noopener">Read at drbo.org ↗</a><a class="ghost" href="https://bible.usccb.org/bible" target="_blank" rel="noopener">USCCB ↗</a></div></div>';
    $("bibleRetry").onclick = () => loadChapter(bookId, ch, hl); $("bibleOther").onclick = () => { const o = [...$("bibleTr").options].find((x) => x.value.startsWith("hao:")); if(o){ $("bibleTr").value = o.value; $("bibleTr").onchange(); } else toast("Other translations haven’t loaded yet"); };
    return false;
  }
}
async function bibleRefGo(text, forceSrc){
  const p = parseRef(text);
  if(!p){ $("bibleOut").innerHTML = '<div class="err">Try a reference like “John 3:16” or “Psalm 23”.</div>'; return; }
  if(forceSrc && $("bibleTr").value !== forceSrc){ await fillTranslations(); if([...$("bibleTr").options].some((o) => o.value === forceSrc)){ $("bibleTr").value = forceSrc; await setSource(forceSrc); } }
  let id = null;
  if(B.src === "drb") id = DRB_LOOKUP[p.nb]; else { const b = findHaoBook(B.books, p.nb); id = b && b.id; }
  if(!id && B.src !== "drb"){ $("bibleTr").value = "drb"; await setSource("drb"); id = DRB_LOOKUP[p.nb]; }
  if(!id){ $("bibleOut").innerHTML = '<div class="err">I couldn’t find a book called “' + esc(p.book) + "” in this translation.</div>"; return; }
  await loadChapter(id, p.ch, p.v1 ? [p.v1, p.v2 || p.v1] : null);
}
async function initBible(){
  $("p-bible").innerHTML = '<h1>The Bible</h1><p class="lead">Read Scripture in the Douay-Rheims and other Catholic translations. Tap the share icon beside any verse to share it.</p>' +
    '<div class="card"><div class="field"><select class="f" id="bibleTr" aria-label="Translation" style="max-width:340px"><option value="drb">Douay-Rheims (Challoner)</option></select><select class="f" id="bibleBook" aria-label="Book" style="max-width:260px"></select><input class="f" type="number" min="1" id="bibleCh" value="1" style="max-width:90px" aria-label="Chapter"><button class="primary" id="bibleGo">Read</button></div>' +
    '<div class="field"><input class="f" id="bibleRef" placeholder="Go to a reference, e.g. John 3:16" aria-label="Reference"><button class="ghost" id="bibleRefGo">Go</button></div>' +
    '<div class="field"><input class="f" id="bibleSearch" aria-label="Search"><button class="ghost" id="bibleSearchGo">' + ic("search") + ' Search</button></div><div class="meta" id="bibleNote"></div></div>' +
    '<div id="bibleSearchOut" class="list" style="margin:14px 0"></div><div id="bibleOut" style="margin-top:16px"></div><div class="row" id="bibleNav" hidden style="margin-top:14px"><button class="ghost" id="biblePrev">' + ic("prev") + ' Previous chapter</button><button class="ghost" id="bibleNext">Next chapter ' + ic("next") + "</button></div>";
  $("bibleBook").innerHTML = DRB_BOOKS.map((b) => '<option value="' + b.id + '">' + esc(b.name) + "</option>").join(""); $("bibleBook").value = "john";
  await setSource("drb");
  $("bibleTr").onchange = async () => { await setSource($("bibleTr").value); $("bibleOut").innerHTML = ""; $("bibleNav").hidden = true; };
  $("bibleBook").onchange = () => { B.book = $("bibleBook").value; $("bibleCh").value = 1; loadChapter(B.book, 1); };
  $("bibleGo").onclick = () => loadChapter($("bibleBook").value, Math.max(1, +$("bibleCh").value || 1));
  $("bibleRefGo").onclick = () => bibleRefGo($("bibleRef").value);
  $("bibleRef").addEventListener("keydown", (e) => { if(e.key === "Enter") bibleRefGo($("bibleRef").value); });
  $("biblePrev").onclick = () => { if(B.ch > 1) loadChapter(B.book, B.ch - 1); };
  $("bibleNext").onclick = async () => { if(await loadChapter(B.book, B.ch + 1)) return; const i = B.books.findIndex((b) => b.id === B.book); if(i >= 0 && i < B.books.length - 1) loadChapter(B.books[i + 1].id, 1); };
  const doSearch = async () => {
    const q = $("bibleSearch").value.trim(); if(!q) return; const out = $("bibleSearchOut"); out.innerHTML = '<div class="empty">Searching…</div>';
    try{
      const d = await getJSON(DRB + "/api/search?q=" + encodeURIComponent(q) + "&limit=40"); const arr = Array.isArray(d) ? d : (d.results || []);
      if(!arr.length){ out.innerHTML = '<div class="empty">No verses found for “' + esc(q) + "”.</div>"; return; }
      out.innerHTML = arr.map((v, i) => { const vs = v.verses || (v.text ? [{ verse:v.verse, text:v.text }] : []); const head = v.heading || ((v.bookName || v.book_title || titleize(String(v.slug || v.book))) + " " + v.chapter + (vs[0] ? ":" + vs[0].verse : "")); return '<button class="item" data-i="' + i + '"><span><b>' + esc(head) + "</b><small>" + esc(vs.map((x) => cleanText(x.text)).join(" ").slice(0, 240)) + '</small></span><span class="go">Open ' + ic("next") + "</span></button>"; }).join("");
      out.querySelectorAll("button").forEach((b) => b.onclick = async () => { const v = arr[+b.dataset.i]; const vs = v.verses || (v.text ? [{ verse:v.verse }] : []); const nums = vs.map((x) => +x.verse).filter(Boolean); $("bibleTr").value = "drb"; await setSource("drb"); loadChapter(v.slug || v.book, +v.chapter, nums.length ? [Math.min(...nums), Math.max(...nums)] : null); $("bibleOut").scrollIntoView({ behavior:"smooth" }); });
    }catch(e){ out.innerHTML = '<div class="err">Search isn’t available right now. <button class="ghost" id="bibleWeb">Search the web instead</button></div>'; $("bibleWeb").onclick = () => siteSearchWeb("drbo.org", q); }
  };
  $("bibleSearchGo").onclick = doSearch; $("bibleSearch").addEventListener("keydown", (e) => { if(e.key === "Enter") doSearch(); });
  fillTranslations();
}
inits.bible = async (force, id, arg) => {
  if(!B.ready) B.ready = initBible(); await B.ready;
  if(arg){ const parts = arg.split("|"); await bibleRefGo(parts[0], parts[1] || "drb"); }
  else if(BIBLE_Q){ const q = BIBLE_Q; BIBLE_Q = ""; $("bibleSearch").value = q; $("bibleSearchGo").click(); }
  else if(!$("bibleOut").innerHTML) loadChapter("john", 1);
};

/* ---------- Catechisms ---------- */
const GUT = (id) => "https://www.gutenberg.org/cache/epub/" + id + "/pg" + id + ".txt";
const CATS_SRC = [
  { id:"ccc", name:"Catechism of the Catholic Church", short:"CCC", kind:"ccc", about:"The universal catechism of the Church (1992, revised 1997). Read by paragraph number.", embed:"https://www.vatican.va/archive/ENG0015/_INDEX.HTM", src:"https://www.vatican.va/content/catechism/en.html", srcName:"Vatican" },
  { id:"bal1", name:"Baltimore Catechism No. 1", short:"Baltimore 1", kind:"qa", gut:14551, about:"The classic question-and-answer catechism for young children, used in American schools for generations.", src:"https://www.gutenberg.org/ebooks/14551", srcName:"Project Gutenberg", embed:"https://www.gutenberg.org/cache/epub/14551/pg14551-images.html" },
  { id:"bal2", name:"Baltimore Catechism No. 2", short:"Baltimore 2", kind:"qa", gut:14552, about:"The Baltimore Catechism for First Communion and confirmation classes. Public domain.", src:"https://www.gutenberg.org/ebooks/14552", srcName:"Project Gutenberg", embed:"https://www.gutenberg.org/cache/epub/14552/pg14552-images.html" },
  { id:"bal3", name:"Baltimore Catechism No. 3", short:"Baltimore 3", kind:"qa", gut:14553, about:"The fuller Baltimore Catechism for older students. Public domain.", src:"https://www.gutenberg.org/ebooks/14553", srcName:"Project Gutenberg", embed:"https://www.gutenberg.org/cache/epub/14553/pg14553-images.html" },
  { id:"canon", name:"Code of Canon Law (1983)", short:"Canon Law", kind:"canon", about:"The law of the Latin Church, from the Vatican. Look up a canon by number, or browse and search the table of contents.", src:"https://www.vatican.va/archive/cod-iuris-canonici/cic_index_en.html", srcName:"Vatican" },
  { id:"comp", name:"Compendium of the Catechism", short:"Compendium", kind:"doc", about:"A short question-and-answer summary of the Catechism of the Catholic Church (2005).", src:"https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html", srcName:"Vatican", embed:"https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html" },
  { id:"trent", name:"Roman Catechism (Council of Trent)", short:"Trent", kind:"doc", about:"The catechism of the Council of Trent (1566), written for parish priests. Translation by McHugh and Callan (1923).", src:"https://fordham.edu/Halsall/mod/romancat.asp", srcName:"Fordham" },
  { id:"pius", name:"Catechism of St. Pius X", short:"Pius X", kind:"doc", about:"A short, classic catechism issued in 1908, in the Hagan translation.", src:"https://www.ewtn.com/catholicism/library/catechism-of-st-pius-x-1286", srcName:"EWTN" }
];
let catCur = "ccc"; const catState = { para:1, qaFilter:"", qaShown:60, hl:null, sel:new Set() };
function parseBaltimore(raw){
  let t = raw.replace(/\r/g, ""); const s = t.search(/\*\*\* ?START OF/i); if(s >= 0) t = t.slice(t.indexOf("\n", s) + 1); const e = t.search(/\*\*\* ?END OF/i); if(e >= 0) t = t.slice(0, e);
  const title = ((raw.match(/^Title:\s*(.+)$/m) || [])[1] || "").trim(); const items = []; let lesson = "";
  const re = /(?:^|\n)[ \t]*(?:(LESSON[^\n]*)|(?:(\d{1,3})\.\s*)?Q\.\s*([\s\S]*?)\n[ \t]*A\.\s*([\s\S]*?))(?=\n[ \t]*(?:\d{1,3}\.\s*)?Q\.|\n[ \t]*LESSON|\n\n\n|$)/g; let m, n = 0;
  while((m = re.exec(t))){ if(m[1]){ lesson = m[1].replace(/\s+/g, " ").trim(); continue; } n++; items.push({ n: m[2] || n, lesson, q: m[3].replace(/\s+/g, " ").trim(), a: m[4].replace(/\s+/g, " ").trim() }); }
  return { title, items, raw: t.trim() };
}
const loadBaltimore = (id) => memo("bal" + id, async () => {
  let raw = null; try{ raw = await getText("data/catechism/" + id + ".txt", { direct:true, ms:8000 }); if(raw.length < 5000 || /^\s*<!doctype/i.test(raw)) raw = null; }catch(e){}
  if(!raw){ const g = CATS_SRC.find((s) => s.id === id).gut; raw = await getText(GUT(g), { ms:25000 }); }
  return parseBaltimore(raw);
});

/* long catechisms read as text: saved copy (data/catechism/<id>.json) → live page through the helper */
const loadCatDoc = (id) => memo("catdoc" + id, async () => {
  try{ const j = JSON.parse(await getText("data/catechism/" + id + ".json", { direct:true, ms:12000 })); if(j && j.sections && j.sections.length > 2) return j; }catch(e){}
  const s = CATS_SRC.find((x) => x.id === id); const raw = await getText(s.src, { ms:40000 }); const p = parseCatDoc(raw);
  if(p.sections.length < 3) throw new Error("bad"); return p;
});
const catDocState = { q:"", shown:25 };
async function drawCatDoc(s){
  const out = $("qaOut"); if(!out) return; let d; try{ d = await loadCatDoc(s.id); }catch(e){ out.innerHTML = '<div class="err">Couldn’t load this text right now. Use “Show the full text here” or “Open on ' + esc(s.srcName) + '”. (If you run this site yourself, the “Update data” action saves a copy.)</div>'; return; }
  const q = catDocState.q.trim().toLowerCase(); const rows = d.sections.map((x, i) => ({ x, i })).filter((r) => !q || (r.x.h + " " + r.x.t).toLowerCase().indexOf(q) >= 0);
  let h = '<div class="reader"><div class="meta">' + rows.length + " section" + (rows.length === 1 ? "" : "s") + (q ? " match" : "") + " · tap a heading to open or close</div>";
  rows.slice(0, catDocState.shown).forEach((r, k) => { h += '<details class="rdg"' + (q && k < 3 ? " open" : "") + '><summary><b>' + hilite(r.x.h, q) + '</b></summary><div class="para">' + hilite(r.x.t, q).replace(/\n/g, "<br>") + "</div></details>"; });
  if(!rows.length) h += '<div class="empty">Nothing matches.</div>'; h += "</div>";
  if(rows.length > catDocState.shown) h += '<p><button class="ghost" id="cdMore">Show more</button></p>';
  out.innerHTML = h; const m = $("cdMore"); if(m) m.onclick = () => { catDocState.shown += 25; drawCatDoc(s); };
}
function renderCatSources(){
  const w = $("catSources"); w.innerHTML = "";
  CATS_SRC.forEach((s) => { const b = document.createElement("button"); b.className = "chip"; b.textContent = s.short; b.setAttribute("aria-pressed", s.id === catCur ? "true" : "false"); b.onclick = () => { catCur = s.id; catDocState.q = ""; catDocState.shown = 25; renderCatSources(); renderCatPanel(); }; w.append(b); });
}
const srcButtons = (s) => (s.src ? '<a class="chip" href="' + esc(s.src) + '" target="_blank" rel="noopener">Open on ' + esc(s.srcName) + " ↗</a> " : "") + (s.embed ? '<button class="chip" id="catEmbedBtn">Show the full text here</button>' : "");
function bindEmbed(s){
  const b = $("catEmbedBtn"); if(!b) return;
  b.onclick = () => { const box = $("catEmbed"); if(box.innerHTML){ box.innerHTML = ""; b.textContent = "Show the full text here"; return; } box.innerHTML = '<iframe style="width:100%;height:70vh;border:1px solid var(--line);border-radius:12px;margin-top:12px;background:#fff" src="' + esc(s.embed) + '" title="' + esc(s.name) + '" loading="lazy" referrerpolicy="no-referrer"></iframe><p class="meta">If this stays blank, the site doesn’t allow embedding. Use “Open on ' + esc(s.srcName) + '”.</p>'; b.textContent = "Hide the full text"; };
}
async function renderCatPanel(opt){
  opt = opt || {}; const s = CATS_SRC.find((x) => x.id === catCur); const box = $("catPanel");
  let h = '<div class="card"><h3>' + esc(s.name) + "</h3><p>" + esc(s.about) + "</p>";
  if(s.kind === "find"){ h += '<button class="primary" id="catFind">Find it online with ' + esc(engine().name) + " ↗</button></div>"; box.innerHTML = h; $("catFind").onclick = () => webSearch(s.q); return; }
  if(s.kind === "link"){ h += '<div class="chips">' + srcButtons(s) + '</div><div id="catEmbed"></div></div>'; box.innerHTML = h; bindEmbed(s); return; }
  if(s.kind === "doc"){
    h += '<div class="field"><input class="f" id="cdFilter" placeholder="Search this text…" value="' + esc(catDocState.q) + '" aria-label="Search this text"></div><div class="chips">' + srcButtons(s) + '</div><div id="catEmbed"></div></div><div id="qaOut" style="margin-top:14px"><div class="empty">Loading…</div></div>';
    box.innerHTML = h; bindEmbed(s); $("cdFilter").oninput = () => { catDocState.q = $("cdFilter").value; catDocState.shown = 25; drawCatDoc(s); }; drawCatDoc(s); return;
  }
  if(s.kind === "canon"){ h += '<div class="chips">' + srcButtons(s) + '</div></div><div id="canonBox" style="margin-top:14px"></div>'; box.innerHTML = h; drawCanon(opt); return; }
  if(s.kind === "ccc"){
    h += '<div class="field"><button class="ghost" id="cccPrev" aria-label="Previous">' + ic("prev") + '</button><input class="f" style="max-width:150px" inputmode="numeric" id="cccNum" value="' + (opt.spec || catState.para) + '" placeholder="1324 or 1324-1327" aria-label="Paragraph number or range"><button class="ghost" id="cccNext" aria-label="Next">' + ic("next") + '</button><button class="primary" id="cccGo">Read paragraph</button></div>' +
      '<div class="field"><input class="f" id="cccWord" placeholder="Search the Catechism by topic (e.g. Eucharist, purgatory)" aria-label="Search the Catechism"><button class="ghost" id="cccWordGo">Search</button><button class="ghost" id="cccTocBtn">Contents</button></div><div class="chips">' + srcButtons(s) + '<a class="chip" href="https://www.scborromeo.org/ccc.htm" target="_blank" rel="noopener">Browse by topic ↗</a></div><div id="catEmbed"></div></div><div id="cccOut" style="margin-top:14px"></div>';
    box.innerHTML = h; bindEmbed(s);
    const gon = () => readCCC($("cccNum").value);
    $("cccGo").onclick = gon; $("cccNum").addEventListener("keydown", (e) => { if(e.key === "Enter") gon(); });
    $("cccPrev").onclick = () => { const r = parseCCC($("cccNum").value) || [1, 1]; $("cccNum").value = Math.max(1, r[0] - 1); gon(); }; $("cccNext").onclick = () => { const r = parseCCC($("cccNum").value) || [1, 1]; $("cccNum").value = Math.min(2865, r[1] + 1); gon(); };
    bindCccSearch(opt);
    readCCC(opt.spec || catState.para); return;
  }
  h += '<div class="field"><input class="f" id="qaFilter" placeholder="Search this catechism…" value="' + esc(opt.filter || catState.qaFilter) + '" aria-label="Search this catechism"></div><div class="chips">' + srcButtons(s) + '</div><div id="catEmbed"></div></div><div id="qaOut" style="margin-top:14px"><div class="empty">Loading…</div></div>';
  box.innerHTML = h; bindEmbed(s);
  $("qaFilter").oninput = () => { catState.qaFilter = $("qaFilter").value; catState.qaShown = 60; drawQA(s.id); };
  if(opt.filter) catState.qaFilter = opt.filter;
  try{ await loadBaltimore(s.id); drawQA(s.id); }catch(e){ $("qaOut").innerHTML = '<div class="err">Couldn’t load this catechism right now. Use “Show the full text here” or “Open on ' + esc(s.srcName) + "”.</div>"; }
}
function hilite(text, q){ const t = esc(text); if(!q) return t; return t.replace(new RegExp("(" + esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); }
function qaSelection(id, rows){
  const nm = CATS_SRC.find((s) => s.id === id).name; const picked = rows.filter((x) => catState.sel.has(String(x.n))); if(!picked.length) return null;
  const nums = picked.map((x) => +x.n).filter((n) => !isNaN(n)).sort((a, b) => a - b); const span = nums.length ? (nums[0] === nums[nums.length - 1] ? "" + nums[0] : nums[0] + "-" + nums[nums.length - 1]) : picked[0].n;
  return { title:nm + " — Q" + span, text:picked.map((x) => "Q. " + x.q + "\nA. " + x.a).join("\n\n") + "\n— " + nm + ", question" + (picked.length > 1 ? "s " : " ") + compress(nums), hash:"catechism:" + id + ":" + span };
}
async function drawQA(id){
  const d = await loadBaltimore(id); const out = $("qaOut"); if(!out) return; const q = catState.qaFilter.trim().toLowerCase();
  if(d.items.length < 10){ out.innerHTML = '<div class="reader"><div class="meta">' + esc(d.title) + '</div><div class="para">' + hilite(d.raw.slice(0, 60000), q) + "</div></div>"; return; }
  const rows = d.items.filter((x) => !q || (x.q + " " + x.a + " " + x.lesson).toLowerCase().indexOf(q) >= 0);
  const hl = catState.hl; if(hl){ const i = rows.findIndex((x) => +x.n === hl[0]); if(i >= catState.qaShown) catState.qaShown = i + 20; }
  let h = '<div class="reader"><div class="meta">' + esc(d.title || "") + " · " + rows.length + " question" + (rows.length === 1 ? "" : "s") + '</div><p class="meta">Tap questions to select them, then Share.</p>', last = "";
  rows.slice(0, catState.qaShown).forEach((x) => { if(x.lesson && x.lesson !== last){ h += '<div class="vh">' + esc(x.lesson) + "</div>"; last = x.lesson; } const on = hl && +x.n >= hl[0] && +x.n <= hl[1]; h += '<div class="qa verse' + (on ? " hl" : "") + '" data-n="' + esc(x.n) + '" tabindex="0"><div class="q"><span class="n">' + esc(x.n) + "</span>" + hilite(x.q, q) + '</div><div class="a">' + hilite(x.a, q) + "</div></div>"; });
  if(!rows.length) h += '<div class="empty">No questions match.</div>';
  h += "</div>"; if(rows.length > catState.qaShown) h += '<p><button class="ghost" id="qaMore">Show more</button></p>';
  out.innerHTML = h;
  const redraw = () => { out.querySelectorAll(".qa").forEach((p) => p.classList.toggle("sel", catState.sel.has(p.dataset.n))); selBar(catState.sel.size, { share:() => { const x = qaSelection(id, rows); if(x) share(x.title, x.text, x.hash); }, copy:() => { const x = qaSelection(id, rows); if(x) copyLink(x.hash); }, clear:() => { catState.sel.clear(); redraw(); } }); };
  out.querySelectorAll(".qa").forEach((p) => { const tog = (e) => { if(e.type === "click" && String(window.getSelection()).length > 1) return; const n = p.dataset.n; if(e.shiftKey && catState.last){ const i1 = rows.findIndex((x) => String(x.n) === catState.last), i2 = rows.findIndex((x) => String(x.n) === n); for(let i = Math.min(i1, i2); i <= Math.max(i1, i2); i++) catState.sel.add(String(rows[i].n)); } else if(catState.sel.has(n)) catState.sel.delete(n); else { catState.sel.add(n); catState.last = n; } redraw(); }; p.onclick = tog; p.onkeydown = (e) => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); tog(e); } }; });
  redraw(); const more = $("qaMore"); if(more) more.onclick = () => { catState.qaShown += 60; drawQA(id); };
  if(hl && !catState.hlDone){ catState.hlDone = true; const f = out.querySelector(".hl"); if(f) f.scrollIntoView({ block:"center" }); }
}
/* CCC: primary source is the Vatican's own copy (vatican.va/archive/ENG0015). Its pages are grouped by article, so we find
   the right page by a small search over the page list in _INDEX.HTM, then pick the paragraph out of that page. Second source: scborromeo.org. */
const VAT = "https://www.vatican.va/archive/ENG0015/";
const CCC_SEEDS = [[1, "__P1.HTM"], [26, "__P8.HTM"], [27, "__P9.HTM"], [50, "__PE.HTM"], [142, "__PU.HTM"], [198, "__P15.HTM"], [422, "__P1D.HTM"], [683, "__P1Y.HTM"], [1066, "__P2T.HTM"], [1076, "__P2U.HTM"], [1212, "__P3F.HTM"], [1420, "__P45.HTM"], [1533, "__P4Q.HTM"], [1691, "__P5E.HTM"], [2052, "__P78.HTM"], [2558, "__P8Z.HTM"], [2759, "__P9V.HTM"]];
const vatPage = (h) => memo("vat" + h, () => getText(VAT + h, { ms:20000 }));
const vatOrder = () => memo("vatidx", async () => { const t = await getText(VAT + "_INDEX.HTM", { ms:20000 }); const seen = new Set(), o = []; (t.match(/__P[0-9A-Z]+\.HTM/gi) || []).forEach((h) => { h = h.toUpperCase().replace(/^__P/, "__P"); if(!seen.has(h)){ seen.add(h); o.push(h); } }); if(o.length < 20) throw new Error("bad"); return o; });
function vatText(html){
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|tr|li|h\d)>/gi, "$&\n"), "text/html");
  doc.querySelectorAll("script,style,sup,a[href^='#'],a[name]").forEach((e) => e.remove());
  return (doc.body.textContent || "").replace(/\r/g, "").replace(/[ \t\u00a0]+/g, " ");
}
function vatParas(html){ // {number: text} with the numbers validated as a rising sequence
  const t = vatText(html), re = /(?:^|\n)\s*(\d{1,4})\s+(?=\S)/g, hits = []; let m;
  while((m = re.exec(t))) hits.push({ n:+m[1], at:m.index + m[0].length, from:m.index });
  const keep = []; let last = 0; for(const h of hits){ if(h.n > last && h.n <= last + 4 + (last ? 0 : 3000) && h.n <= 2865){ keep.push(h); last = h.n; } }
  const o = {}; keep.forEach((h, i) => { o[h.n] = t.slice(h.at, i + 1 < keep.length ? keep[i + 1].from : t.length).replace(/\n{2,}/g, "\n").replace(/\n(?=[IVX]+\.\s|[A-Z][A-Z ,'’\-]{12,}\n)[\s\S]*$/, "").trim(); });
  return o;
}
async function vatFind(n){
  const order = await vatOrder(); const idx = {}; order.forEach((h, i) => idx[h] = i);
  const seeds = CCC_SEEDS.filter((x) => idx[x[1]] != null).map((x) => [x[0], idx[x[1]]]).sort((a, b) => a[1] - b[1]);
  let lo = 0, hi = order.length - 1; seeds.forEach((x) => { if(x[0] <= n) lo = Math.max(lo, x[1]); }); const next = seeds.filter((x) => x[0] > n).map((x) => x[1]); if(next.length) hi = Math.min(...next) - 1; if(hi < lo) hi = lo;
  let probe = {}; try{ probe = JSON.parse(load("sa_cccprobe") || "{}"); }catch(e){}
  const first = async (i) => { const h = order[i]; if(probe[h] != null) return probe[h]; const p = vatParas(await vatPage(h)); const k = Object.keys(p).map(Number); probe[h] = k.length ? Math.min(...k) : 0; store("sa_cccprobe", JSON.stringify(probe)); return probe[h]; };
  while(lo < hi){ const mid = Math.ceil((lo + hi) / 2); const f = await first(mid); if(f === 0){ hi = mid - 1; continue; } if(f <= n) lo = mid; else hi = mid - 1; }
  return order[lo];
}
async function cccVatican(n){
  const h = await vatFind(n); const p = vatParas(await vatPage(h)); if(p[n] && p[n].length > 20) return p[n];
  const order = await vatOrder(), i = order.indexOf(h); for(const j of [i + 1, i - 1]){ if(order[j]){ const q = vatParas(await vatPage(order[j])); if(q[n] && q[n].length > 20) return q[n]; } }
  throw new Error("not found");
}
async function cccScb(n){
  const html = await getText("https://www.scborromeo.org/ccc/para/" + n + ".htm");
  const doc = new DOMParser().parseFromString(html, "text/html"); doc.querySelectorAll("script,style,nav,header,footer,a[href*='ccc.htm']").forEach((e) => e.remove());
  let txt = [...doc.querySelectorAll("p")].map((p) => p.textContent.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n\n");
  if(!txt) txt = (doc.body.textContent || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim(); if(!txt) throw new Error("empty"); return txt;
}
async function cccPara(n){
  const ck = "sa_ccc_" + n; const hit = load(ck); if(hit) return hit;
  let txt = null, err = null;
  try{ txt = await cccVatican(n); }catch(e){ err = e; }
  if(!txt){ try{ txt = await cccScb(n); }catch(e){ err = err || e; } }
  if(!txt) throw err || new Error("empty");
  txt = txt.replace(/\n{3,}/g, "\n\n").trim(); store(ck, txt); return txt;
}
function parseCCC(v){ const m = String(v).trim().match(/^(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?$/); if(!m) return null; let a = Math.min(2865, Math.max(1, +m[1])), b = m[2] ? Math.min(2865, Math.max(1, +m[2])) : a; if(b < a) b = a; if(b - a > 11) b = a + 11; return [a, b]; }
async function readCCC(spec){
  const r = parseCCC(spec) || [1, 1]; const [a, b] = r; catState.para = a; const out = $("cccOut"); if(!out) return; out.innerHTML = '<div class="empty">Loading ' + (a === b ? "paragraph " + a : "paragraphs " + a + "–" + b) + "…</div>";
  try{
    const parts = []; for(let n = a; n <= b; n++) parts.push(await cccPara(n));
    const lab = a === b ? "§" + a : "§§" + a + "–" + b; const hash = "ccc:" + (a === b ? a : a + "-" + b);
    out.innerHTML = '<div class="reader"><div class="meta">Catechism of the Catholic Church · ' + lab + "</div>" + parts.map((t, i) => '<div class="para">' + (a === b ? "" : "<b>" + (a + i) + ".</b> ") + esc(t) + "</div>").join("<br>") + '<p class="row"><button class="ghost" id="cccShare">' + ic("share") + ' Share</button><button class="ghost" id="cccCopy">' + ic("link") + " Copy link</button></p></div>";
    const text = () => "“" + parts.map((t, i) => (a === b ? "" : (a + i) + ". ") + t.replace(/\s+/g, " ")).join(" ").slice(0, 1800) + "” — Catechism of the Catholic Church, " + lab;
    $("cccShare").onclick = () => share("CCC " + lab, text(), hash); $("cccCopy").onclick = () => copyLink(hash);
  }catch(e){ out.innerHTML = '<div class="err">Couldn’t load that paragraph right now. <a href="https://www.scborromeo.org/ccc/para/' + a + '.htm" target="_blank" rel="noopener">Open it on the source ↗</a>, read the <a href="https://www.vatican.va/archive/ENG0015/_INDEX.HTM" target="_blank" rel="noopener">official text on vatican.va ↗</a>, or use “Show the full text here”.</div>'; }
}
inits.catechism = (force, id, arg) => {
  const root = $("p-catechism");
  if(!root.dataset.ok){ root.dataset.ok = 1; root.innerHTML = '<h1>Catechisms</h1><p class="lead">The Catechism of the Catholic Church, the Baltimore Catechisms and more. Tap Share on a paragraph or answer to send it.</p><div class="chips" id="catSources"></div><div id="catPanel"></div>'; }
  if(id === "catechism" && arg && arg.indexOf("toc:") === 0){ catCur = "ccc"; renderCatSources(); renderCatPanel({ tocPage:arg.slice(4) }); return; }
  if(id === "catechism" && arg && arg.indexOf("canon:") === 0){ catCur = "canon"; renderCatSources(); renderCatPanel({ canon:arg.slice(6) }); return; }
  if(id === "ccc" && arg){ catCur = "ccc"; renderCatSources(); renderCatPanel({ spec:arg }); return; }
  if(id === "catechism" && arg && /^bal\d:/.test(arg)){ const [cid, rg] = arg.split(":"); const nn = rg.split("-").map(Number); catCur = cid; catState.hl = [nn[0], nn[1] || nn[0]]; catState.hlDone = false; catState.sel.clear(); renderCatSources(); renderCatPanel({}); return; }
  if(CAT_Q){ catCur = "bal2"; const q = CAT_Q; CAT_Q = ""; renderCatSources(); renderCatPanel({ filter:q }); return; }
  if(!$("catPanel").innerHTML){ renderCatSources(); renderCatPanel(); }
};

/* ---------- Prayers ---------- */
const FE = "https://www.fisheaters.com/";
const PR = { src:"built", q:"", lang:"en", open:null, fe:null, plOpen:null, g:new Set(), kind:(typeof S !== "undefined" && S.defForm === "ef") ? "ef" : "of" };
const PRAYER_LINKS = [
  ["USCCB — Prayers","https://www.usccb.org/prayers","Prayers for every occasion"],["EWTN — Devotions & Prayers","https://www.ewtn.com/catholicism/devotions","Rosary, chaplets and novenas"],
  ["Vatican — Compendium prayers","https://www.vatican.va/archive/ENG0015/__P7C.HTM","Prayers from the Catechism"],["New Advent — Prayers","https://www.newadvent.org/prayers/","Classic prayers"],
  ["Divinum Officium","https://www.divinumofficium.com","The Divine Office, 1962 and other rubrics"],["Praying Latin","https://www.prayinglatin.com","Latin prayers and devotions"],["Hallow","https://hallow.com","Prayer app"]
];
async function loadFEPrayers(){
  return memo("feprayers", async () => {
    const html = await getText(FE + "prayers.html", { ms:25000 });
    const doc = new DOMParser().parseFromString(html, "text/html"); const seen = new Set(), items = [];
    doc.querySelectorAll('a[href^="#"]').forEach((a) => { const id = a.getAttribute("href").slice(1), t = a.textContent.replace(/\s+/g, " ").trim(); if(id && t && t.length < 80 && !seen.has(id)){ seen.add(id); items.push({ id, t }); } });
    items.forEach((x) => { const m = new RegExp("(?:id|name)=[\"']" + x.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\"']", "i").exec(html); x.pos = m ? m.index : -1; });
    const found = items.filter((x) => x.pos >= 0).sort((a, b) => a.pos - b.pos);
    found.forEach((x, i) => { const end = i + 1 < found.length ? found[i + 1].pos : x.pos + 6000; const start = html.lastIndexOf("<", x.pos); x.html = clean(html.slice(start < 0 ? x.pos : start, end), FE + "prayers.html"); });
    return found.filter((x) => x.html.replace(/<[^>]+>/g, "").trim().length > 20);
  });
}
function prayerCard(p){
  const la = PR.lang === "la" && p.la; const text = la ? p.la : p.en;
  return '<div class="reader" style="margin-bottom:14px" id="pr-' + p.id + '"><h2>' + esc(p.t) + (edPickPrayer(p) ? EDCHIP : "") + "</h2>" + (p.la ? '<div class="chips"><button class="chip" data-l="en" aria-pressed="' + !la + '">English</button><button class="chip" data-l="la" aria-pressed="' + !!la + '">Latin</button></div>' : "") + '<div class="para">' + esc(text) + '</div><p class="row"><button class="ghost" data-sh="' + p.id + '">' + ic("share") + ' Share</button><button class="ghost" data-cp="' + p.id + '">' + ic("copy") + " Copy</button></p></div>";
}
const prText = (id) => { const p = PRAYERS.find((x) => x.id === id); return p ? (PR.lang === "la" && p.la ? p.la : p.en) : ""; };
function prGroup(id, title, inner, note, force){ const open = force || PR.g.has(id); return '<details class="card bkgrp prgrp" data-g="' + id + '"' + (open ? " open" : "") + "><summary><b>" + title + "</b>" + (note ? ' <span class="meta">' + note + "</span>" : "") + "</summary>" + inner + "</details>"; }
const KIND_NAME = { of:"New Mass (Ordinary Form)", ef:"Traditional Latin Mass (1962)", get ec(){ return (S.byz === "mel" ? "Melkite" : "Ruthenian") + " Divine Liturgy (Byzantine)"; } };
const KIND_SHORT = { of:"New Mass", ef:"Traditional Latin Mass", get ec(){ return (S.byz === "mel" ? "Melkite" : "Ruthenian") + " Divine Liturgy"; } };
const kindSwitch = (what) => '<div class="row kindrow" style="margin:6px 0 12px;flex-wrap:wrap"><span class="meta">Showing: <b>' + KIND_NAME[PR.kind || "of"] + "</b></span>" + KINDS_ON().filter((k) => k !== (PR.kind || "of")).map((k) => '<button class="ghost" data-kind="' + k + '">Switch to the ' + KIND_SHORT[k] + "</button>").join("") + "</div>";
const langSwitch = () => '<div class="chips"><button class="chip" data-l="en" aria-pressed="' + (PR.lang !== "la") + '">English</button><button class="chip" data-l="la" aria-pressed="' + (PR.lang === "la") + '">Latin</button></div>';
function massHTML(){
  const parts = PR.kind === "ef" ? MASS_EF : PR.kind === "ec" ? MASS_EC : MASS_OF; const la = PR.lang === "la" && PR.kind !== "ec";
  return kindSwitch() + (PR.kind === "ec" ? "" : langSwitch()) + parts.map((m) => {
    let h = '<div class="mpart"><h4>' + esc(m[0]) + "</h4>" + (m[1] ? '<p class="meta">' + esc(m[1]) + "</p>" : "");
    const body = la ? (m[2] || m[3]) : (m[3] || m[2]); if(body) h += '<div class="para">' + esc(body) + "</div>";
    m.slice(4).forEach((t) => { if(t === "readings") h += '<p><a class="ghost" href="#readings">Today’s readings</a></p>'; else if(t === "credo" || t === "pater"){ const id = MASS_REF[t]; h += '<div class="para">' + esc(prText(id)) + "</div>"; } else if(/^bible:/.test(t)) h += '<p><a class="ghost" href="#' + esc(t) + '">Read it in the Bible</a></p>'; else if(/℣/.test(t)) h += '<div class="para">' + esc(t) + "</div>"; });
    return h + "</div>"; }).join("") + (PR.kind === "ec" ? '<p class="meta">' + esc(MASS_NOTE_EC) + '</p>' : PR.kind === "of" ? '<p class="meta">' + esc(MASS_NOTE_OF) + ' <a href="https://www.usccb.org/prayer-and-worship/the-mass" target="_blank" rel="noopener">USCCB: The Mass ↗</a></p>' : '<p class="meta">Latin text of the 1962 Missal with a traditional English rendering. The Canon is prayed silently by the priest.</p>');
}

/* ---- Divine Office (Traditional, 1960 rubrics): the hour is read from Divinum Officium and shown here ---- */
const OFFICE_CMD = { Matins:"Matutinum", Lauds:"Laudes", Prime:"Prima", Terce:"Tertia", Sext:"Sexta", None:"Nona", Vespers:"Vesperae", Compline:"Completorium" };
const ofIso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function doOfficeUrl(iso, hr){ const [y, m, d] = iso.split("-"); return "https://www.divinumofficium.com/cgi-bin/horas/officium.pl?date1=" + m + "-" + d + "-" + y + "&date=" + m + "-" + d + "-" + y + "&command=pray" + OFFICE_CMD[hr] + "&version=" + encodeURIComponent("Rubrics 1960 - 1960") + "&lang1=Latin&lang2=English&votive=Hodie"; }
function officeReader(){
  const iso = PR.ofd || ofIso(new Date());
  return langSwitch() + '<div class="row" style="flex-wrap:wrap;margin:8px 0"><input class="f" type="date" id="ofDate" value="' + iso + '" aria-label="Date" style="width:auto"><span class="meta">Day and rubrics: 1960 (the 1962 Missal’s calendar)</span></div><div class="chips" id="ofHours">' + OFFICE_EF.map((h) => '<button class="chip" data-ofhr="' + h[0] + '" aria-pressed="' + (PR.ofh === h[0]) + '">' + esc(h[0]) + "</button>").join("") + '</div><div id="ofOut" style="margin-top:10px">' + (PR.ofh ? "" : '<p class="meta">Choose an hour to read it here, for the date above.</p>') + "</div>";
}
function officeClean(td){
  const RED = /^(red|#?f00|#?ff0000|#?c00|#?cc0000|#?b22222|#?dc143c|#?800000|#?a00|#?990000|#?8b0000)$/i;
  const walk = (n) => { let h = ""; n.childNodes.forEach((c) => { if(c.nodeType === 3) h += esc(c.nodeValue.replace(/\s+/g, " ")); else if(c.nodeType === 1){ const t = c.tagName.toLowerCase(); if(t === "br") h += "<br>"; else if(t === "i" || t === "em") h += "<i>" + walk(c) + "</i>"; else if(t === "b" || t === "strong") h += "<b>" + walk(c) + "</b>"; else if(t === "font" && RED.test((c.getAttribute("color") || "").trim())) h += '<span class="rub">' + walk(c) + "</span>"; else if(/^(p|div|h[1-6]|li|center)$/.test(t)) h += "<br>" + walk(c) + "<br>"; else if(t === "a" || t === "img" || t === "input" || t === "select") h += t === "a" ? walk(c) : ""; else h += walk(c); } }); return h; };
  const html = walk(td).replace(/(<br>\s*){3,}/g, "<br><br>").replace(/^(\s|<br>)+|(\s|<br>)+$/g, ""); return { html, text:html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim() };
}
function parseOffice(html){
  const doc = new DOMParser().parseFromString(html, "text/html"); doc.querySelectorAll("script,style,form,select,input,button,noscript,link,meta").forEach((e) => e.remove());
  const rows = [...doc.querySelectorAll("tr")].filter((tr) => !tr.querySelector("tr")), out = [];
  rows.forEach((tr) => { const cells = [...tr.children].filter((c) => /^t[dh]$/i.test(c.tagName)).map(officeClean).filter((x) => x.text.length > 1); if(cells.length) out.push(cells); });
  return out;
}
async function loadOffice(hr){
  const out = $("ofOut"); if(!out) return; PR.ofh = hr; const iso = PR.ofd || ofIso(new Date());
  document.querySelectorAll("#ofHours [data-ofhr]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ofhr === hr));
  const url = doOfficeUrl(iso, hr), link = '<p class="row" style="flex-wrap:wrap"><a class="ghost" target="_blank" rel="noopener" href="' + url + '">' + ic("external") + " Open this hour on Divinum Officium</a></p>";
  out.innerHTML = '<div class="empty">Loading ' + esc(hr) + "…</div>";
  let html = null; try{ html = await memo("office" + iso + hr, () => getText(url, { ms:30000, check:(t) => t.length > 2500 && !/just a moment|cf-browser-verification|challenge-platform/i.test(t.slice(0, 3000)) })); }catch(e){}
  if(PR.ofh !== hr || !$("ofOut")) return;
  if(!html){ out.innerHTML = '<div class="err">This hour couldn’t be loaded here. Divinum Officium doesn’t let other websites read it directly, and the backup route didn’t answer. Open it on their site; it always works in your own browser.</div>' + link; return; }
  const rows = parseOffice(html); const la = PR.lang === "la";
  if(!rows.length){ out.innerHTML = '<div class="err">The hour loaded, but I couldn’t sort its text out. Open it on Divinum Officium.</div>' + link; return; }
  out.innerHTML = '<div class="reader">' + rows.map((cells) => { const c = cells.length > 1 ? (la ? cells[0] : cells[1]) : cells[0]; return '<div class="para" style="margin-bottom:10px">' + c.html + "</div>"; }).join("") + "</div>" + '<p class="meta">Text: Divinum Officium (open source). Psalms and prayers are read there for the date and rubrics above.</p>' + link;
}
function officeHTML(){
  if(PR.kind === "ec") return kindSwitch() + '<p class="meta">Eastern Catholics pray the daily cycle from the Horologion (Book of Hours): ' + OFFICE_EC.map((x) => "<b>" + esc(x[0]) + "</b> — " + esc(x[1])).join("; ") + '.</p><p class="meta">Free texts: <a href="https://www.oca.org/liturgics" target="_blank" rel="noopener">OCA Liturgics ↗</a></p>';
  const hrs = PR.kind === "ef" ? OFFICE_EF : OFFICE_OF; const lk = OFFICE_LINKS[PR.kind];
  return kindSwitch() + '<p class="meta">The Divine Office is the Church’s daily prayer, built mainly from the Psalms. ' + (PR.kind === "ef" ? "The traditional Roman Breviary has eight hours." : "The Liturgy of the Hours has five hours.") + '</p><div class="list">' + hrs.map((h) => '<div class="item" style="cursor:default"><span><b>' + esc(h[0]) + "</b><small>" + esc(h[1]) + " · " + esc(h[2]) + "</small></span></div>").join("") + '</div><h4 style="margin:14px 0 6px">Pray it here</h4>' + (PR.kind === "ef" ? officeReader() : "") + '<h4 style="margin:14px 0 6px">Pray it today</h4><div class="list">' + lk.map((l) => '<a class="item" href="' + l[1] + '" target="_blank" rel="noopener"><span><b>' + esc(l[0]) + "</b><small>" + esc(l[2]) + '</small></span><span class="go">Open ' + ic("external") + "</span></a>").join("") + "</div>";
}
function builtGroups(){
  const d = new Date(); const dec = d.getMonth() === 11 ? d.getDate() : 0; let h = "";
  PRAYER_GROUPS.forEach((g) => { const l = PRAYERS.filter((p) => PRAYER_CAT[p.id] === g[0]); if(l.length) h += prGroup(g[0], g[1], l.map(prayerCard).join(""), "(" + l.length + ")"); });
  h += prGroup("mass", "The Mass", massHTML(), "Order of the Mass, New or Traditional");
  h += prGroup("office", "The Divine Office", officeHTML(), "The hours of the day");
  h += prGroup("oant", "The O Antiphons", '<p class="meta">Sung before and after the Magnificat at Vespers from December 17 to 23, and the source of “O Come, O Come, Emmanuel”.</p>' + OANT.map((o) => (dec === o.day ? '<p class="chip" style="cursor:default">Today’s antiphon</p>' : "") + prayerCard(o)).join(""), "(Dec 17–23)", dec >= 17 && dec <= 24 && PR.g.size === 0);
  h += prGroup("litanies", "Litanies", '<p class="meta">Each litany has its own section.</p>' + LITANIES.map((l) => '<details class="bksub" data-g="' + l.id + '"' + (PR.g.has(l.id) ? " open" : "") + "><summary><b>" + esc(l.t) + "</b></summary>" + prayerCard(l) + "</details>").join(""), "(" + LITANIES.length + ")");
  return h;
}
function drawPrayers(){
  const root = $("p-prayers"); const f = S.show; PR.kind = kind();
  let body = "";
  if(PR.src === "built"){
    const q = PR.q.toLowerCase(); const list = PRAYERS.filter((p) => !q || fz(q, p.t + " " + p.en + " " + (p.tags || ""))).map((p, i) => ({ p, i, e:edPickPrayer(p) ? 1 : 0 })).sort((a, b) => (b.e - a.e) || (a.i - b.i)).map((o) => o.p);
    body = PR.open ? list.filter((p) => p.id === PR.open).map(prayerCard).join("") + '<p><button class="ghost" id="allPr">Show all prayers</button></p>' : q ? (list.length ? list.slice(0, 40).map(prayerCard).join("") : '<div class="empty">No prayers match.</div>') : builtGroups();
  } else if(PR.src === "pl"){
    body = '<div id="plBox"></div>';
  } else if(PR.src === "fe"){
    body = '<div id="feBox"><div class="empty">Loading prayers from FishEaters…</div></div>';
  } else body = '<div class="list">' + PRAYER_LINKS.map((l) => '<a class="item" href="' + l[1] + '" target="_blank" rel="noopener"><span><b>' + l[0] + "</b><small>" + l[2] + '</small></span><span class="go">Open ' + ic("external") + "</span></a>").join("") + '</div><p class="field"><input class="f" id="prWeb" placeholder="Search the web for a prayer…"><button class="ghost" id="prWebGo">Search</button></p>';
  root.innerHTML = '<h1>Prayers</h1><p class="lead">Classic Catholic prayers in English and Latin.</p>' +
    '<div class="chips"><button class="chip" data-s="built" aria-pressed="' + (PR.src === "built") + '">Common prayers</button><button class="chip" data-s="fe" aria-pressed="' + (PR.src === "fe") + '">FishEaters</button><button class="chip" data-s="pl" aria-pressed="' + (PR.src === "pl") + '">Praying Latin</button><button class="chip" data-s="more" aria-pressed="' + (PR.src === "more") + '">More sources</button></div>' +
    (PR.src !== "more" ? '<div class="field"><input class="f" id="prQ" placeholder="Find a prayer (Hail Mary, rosary, Mary, Latin…)" value="' + esc(PR.q) + '"></div>' : "") + body;
  root.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { PR.src = b.dataset.s; PR.open = null; drawPrayers(); });
  if($("prQ")) $("prQ").oninput = () => { PR.q = $("prQ").value; PR.open = null; const pos = $("prQ").selectionStart; if(PR.src === "built") drawPrayers(); else if(PR.src === "pl") drawPL(); else drawFE(); const e = $("prQ"); if(e){ e.focus(); e.setSelectionRange(pos, pos); } };
  root.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { PR.lang = b.dataset.l; drawPrayers(); });
  root.querySelectorAll("[data-kind]").forEach((b) => b.onclick = () => { PR.kind = b.dataset.kind || "of"; PR.g.add("mass"); setForm(PR.kind); drawPrayers(); });
  root.querySelectorAll("details[data-g]").forEach((d) => d.addEventListener("toggle", () => { if(d.open) PR.g.add(d.dataset.g); else PR.g.delete(d.dataset.g); }));
  root.querySelectorAll("[data-sh]").forEach((b) => b.onclick = () => { const p = PRAYERS.find((x) => x.id === b.dataset.sh); share(p.t, p.t + "\n\n" + (PR.lang === "la" && p.la ? p.la : p.en), "prayer:" + p.id); });
  root.querySelectorAll("[data-cp]").forEach((b) => b.onclick = async () => { const p = PRAYERS.find((x) => x.id === b.dataset.cp); try{ await navigator.clipboard.writeText(p.t + "\n\n" + (PR.lang === "la" && p.la ? p.la : p.en)); toast("Copied"); }catch(e){} });
  if($("allPr")) $("allPr").onclick = () => { PR.open = null; drawPrayers(); };
  if($("prWebGo")) $("prWebGo").onclick = () => { const v = $("prWeb").value.trim(); if(v) webSearch(v + " Catholic prayer"); };
  root.querySelectorAll("[data-ofhr]").forEach((b) => b.onclick = () => loadOffice(b.dataset.ofhr));
  if($("ofDate")) $("ofDate").onchange = () => { PR.ofd = $("ofDate").value || ofIso(new Date()); if(PR.ofh) loadOffice(PR.ofh); };
  if(PR.kind === "ef" && PR.ofh && $("ofOut")) loadOffice(PR.ofh);
  if(PR.src === "fe") drawFE();
  if(PR.src === "pl") drawPL();
}

/* ---- Praying Latin (prayinglatin.com) ---- */
const PL = "https://www.prayinglatin.com/";
const PL_PAGES = [
  ["The Holy Rosary in Latin","the-holy-rosary/"],["Prayers to Our Lord Jesus","prayers-to-our-Lord-Jesus"],["The Holy Face Chaplet","the-holy-face-chaplet/"],["Prayers to the Holy Ghost","prayers-to-the-holy-ghost"],
  ["Adoration & Divine Praises","divine-praises-adoration"],["Prayers Imploring Mercy","prayers-imploring-mercy/"],["Act of Contrition and Confiteor","act-of-contrition-and-confiteor"],["Acts of Faith, Hope, Charity","acts-of-faith-hope-charity"],
  ["Creeds of the Church","creeds-of-the-church"],["Prayers to the Saints","prayers-to-the-saints/"],["Prayers to Our Lady","prayers-to-our-lady/"],["Prayers to St. Joseph","prayers-to-st-joseph/"],
  ["Prayers to the Angels","prayers-to-the-angels/"],["Prayers to St. Michael","st-michael-prayers"],["Prayers for Meals","prayers-for-meals/"],["Traditional Latin Mass Prayers","traditional-latin-mass-prayers"],
  ["Prayers Before and After Mass","prayers-before-and-after-mass/"],["Blessing of Holy Water","blessed-holy-water/"],["St. Benedict Medal","st-benedict-medal/"],["Traditional Chaplets","traditional-chaplets/"],
  ["The Divine Office","the-divine-office/"],["How to Pray the Rosary","how-to-pray-the-rosary/"],["Why Pray in Latin","why-pray-in-latin/"]
];
async function drawPL(){
  const box = $("plBox"); if(!box) return; const q = PR.q.toLowerCase();
  if(isMuted(PL)){ box.innerHTML = '<div class="note">Praying Latin is muted in the Catholic Hub.</div>'; return; }
  if(PR.plOpen){
    const it = PL_PAGES.find((x) => x[1] === PR.plOpen); const url = PL + PR.plOpen;
    box.innerHTML = '<p><button class="ghost" id="plBack">' + ic("prev") + ' All Praying Latin prayers</button></p><div class="reader"><h2>' + esc(it ? it[0] : "Praying Latin") + '</h2><div id="plBody"><div class="empty">Loading…</div></div></div>';
    $("plBack").onclick = () => { PR.plOpen = null; drawPL(); };
    try{ const html = await getText(url, { ms:25000 }); const body = clean(mainOf(html, [".entry-content", "article", "main"]), url); if(body.replace(/<[^>]+>/g, "").trim().length < 80) throw new Error("short");
      $("plBody").innerHTML = body + '<p class="meta">From Praying Latin; all rights remain with its authors. <a href="' + esc(url) + '" target="_blank" rel="noopener">Open the original ↗</a></p>'; }
    catch(e){ if($("plBody")) $("plBody").innerHTML = '<div class="err">Couldn’t read this page here. <a href="' + esc(url) + '" target="_blank" rel="noopener">Open it on Praying Latin ↗</a></div>'; }
    return;
  }
  const list = PL_PAGES.filter((x) => !q || fz(q, x[0]));
  box.innerHTML = '<p class="meta">Latin prayers and devotions from <a href="' + PL + '" target="_blank" rel="noopener">prayinglatin.com</a>, shown here for reading.</p>' + (list.length ? '<div class="list">' + list.map((x) => '<button class="item" data-pl="' + esc(x[1]) + '"><span><b>' + esc(x[0]) + '</b></span><span class="go">Read ' + ic("next") + "</span></button>").join("") + "</div>" : '<div class="empty">Nothing matches.</div>');
  box.querySelectorAll("[data-pl]").forEach((b) => b.onclick = () => { PR.plOpen = b.dataset.pl; drawPL(); window.scrollTo(0, 0); });
}
async function drawFE(){
  const box = $("feBox"); if(!box) return;
  if(isMuted(FE)){ box.innerHTML = '<div class="note">FishEaters is muted in the Catholic Hub. Unmute it there to use it here.</div>'; return; }
  try{
    const items = await loadFEPrayers(); const q = PR.q.toLowerCase(); const list = items.filter((x) => !q || fz(q, x.t));
    if(PR.feOpen){ const x = items.find((y) => y.id === PR.feOpen); if(x){ box.innerHTML = '<p><button class="ghost" id="feBack">' + ic("prev") + ' All FishEaters prayers</button></p><div class="reader"><h2>' + esc(x.t) + "</h2>" + x.html + '<p class="meta">Source: <a href="' + FE + "prayers.html#" + esc(x.id) + '" target="_blank" rel="noopener">FishEaters ↗</a> — shown here for reading; all rights remain with the site.</p><p><button class="ghost" id="feSh">' + ic("share") + " Share</button></p></div>"; $("feBack").onclick = () => { PR.feOpen = null; drawFE(); }; $("feSh").onclick = () => share(x.t, x.t + " — FishEaters", ""); return; } }
    box.innerHTML = list.length ? '<div class="list">' + list.map((x) => '<button class="item" data-id="' + esc(x.id) + '"><span><b>' + esc(x.t) + '</b></span><span class="go">Read ' + ic("next") + "</span></button>").join("") + "</div>" : '<div class="empty">No FishEaters prayers match.</div>';
    box.querySelectorAll("[data-id]").forEach((b) => b.onclick = () => { PR.feOpen = b.dataset.id; drawFE(); window.scrollTo(0, 0); });
  }catch(e){ box.innerHTML = '<div class="err">Couldn’t load the FishEaters prayers right now. <a href="' + FE + 'prayers.html" target="_blank" rel="noopener">Open FishEaters prayers ↗</a> — the built-in library works offline.</div>'; }
}
inits.prayers = (force, id, arg) => { if(id === "prayer" && arg){ PR.src = "built"; PR.open = arg; PR.q = ""; } if(force !== true || !$("p-prayers").innerHTML || id === "prayer") drawPrayers(); };
