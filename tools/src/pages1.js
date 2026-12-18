/* ===================== Bible, Catechism, Prayers ===================== */
const DRB = "https://thedouayrheims.com", HAO = "https://bible.helloao.org/api";
const DRB_SLUGS = "genesis exodus leviticus numbers deuteronomy josue judges ruth 1-kings 2-kings 3-kings 4-kings 1-paralipomenon 2-paralipomenon 1-esdras 2-esdras tobias judith esther job psalms proverbs ecclesiastes canticle-of-canticles wisdom ecclesiasticus isaie jeremie lamentations baruch ezechiel daniel osee joel amos abdias jonas micheas nahum habacuc sophonias aggeus zacharias malachias 1-machabees 2-machabees matthew mark luke john acts romans 1-corinthians 2-corinthians galatians ephesians philippians colossians 1-thessalonians 2-thessalonians 1-timothy 2-timothy titus philemon hebrews james 1-peter 2-peter 1-john 2-john 3-john jude apocalypse".split(" ");
const titleize = (s) => s.split("-").map((w) => /^\d/.test(w) ? w : (w === "of" ? w : w[0].toUpperCase() + w.slice(1))).join(" ").replace(/^(\d) /, "$1 ");
const DRB_BOOKS = DRB_SLUGS.map((s) => ({ id:s, name:titleize(s) }));
const DRB_ALIAS = { josue:["joshua"], "1-kings":["1samuel","1sam"], "2-kings":["2samuel","2sam"], "3-kings":["1kings"], "4-kings":["2kings"], "1-paralipomenon":["1chronicles"], "2-paralipomenon":["2chronicles"], "1-esdras":["ezra"], "2-esdras":["nehemiah"], tobias:["tobit"], psalms:["psalm"], "canticle-of-canticles":["songofsongs","songofsolomon","canticles","songofsong"], ecclesiasticus:["sirach"], isaie:["isaiah"], jeremie:["jeremiah"], ezechiel:["ezekiel"], osee:["hosea"], abdias:["obadiah"], jonas:["jonah"], micheas:["micah"], habacuc:["habakkuk"], sophonias:["zephaniah"], aggeus:["haggai"], zacharias:["zechariah"], malachias:["malachi"], "1-machabees":["1maccabees"], "2-machabees":["2maccabees"], apocalypse:["revelation","revelations"] };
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
    const list = (d.translations || d || []).filter((t) => /^en/i.test(t.language || t.languageCode || "") || /english/i.test(t.languageEnglishName || t.languageName || ""));
    B.trans = list.map((t) => ({ id:t.id, name:(t.englishName || t.name || t.id) + " (" + t.id + ")" })).sort((a, b) => a.name.localeCompare(b.name));
  }catch(e){ B.trans = []; }
  return B.trans;
}
async function fillTranslations(){
  const sel = $("bibleTr"); const cur = sel.value || "drb"; const tr = await loadTranslations();
  let h = '<optgroup label="Catholic"><option value="drb">Douay-Rheims (Challoner)</option><option value="nabre">NABRE (read on USCCB)</option></optgroup>';
  if(tr.length) h += '<optgroup label="More translations (English)">' + tr.map((t) => '<option value="hao:' + esc(t.id) + '">' + esc(t.name) + "</option>").join("") + "</optgroup>";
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
async function loadChapter(bookId, ch, hl){
  const out = $("bibleOut"); out.innerHTML = '<div class="empty">Loading…</div>';
  const book = B.books.find((b) => b.id === bookId), bname = book ? book.name : bookId;
  try{
    const verses = [];
    if(B.src === "drb"){
      const d = await getJSON(DRB + "/api/chapter/" + encodeURIComponent(bookId) + "/" + ch);
      (d.verses || []).forEach((v, i) => verses.push({ n: v.verse != null ? v.verse : (v.number != null ? v.number : i + 1), t: v.text || "" }));
    }else{
      const d = await getJSON(HAO + "/" + B.src.slice(4) + "/" + encodeURIComponent(bookId) + "/" + ch + ".json");
      ((d.chapter && d.chapter.content) || d.content || []).forEach((c) => {
        if(c.type === "verse") verses.push({ n:c.number, t:haoFlat(c.content).replace(/\s+/g, " ").trim() });
        else if(c.type === "heading" || c.type === "hebrew_subtitle") verses.push({ h:haoFlat(c.content).trim() });
      });
    }
    if(!verses.length) throw new Error("empty");
    B.book = bookId; B.ch = ch; $("bibleBook").value = bookId; $("bibleCh").value = ch;
    const trName = $("bibleTr").selectedOptions[0] ? $("bibleTr").selectedOptions[0].textContent : "";
    let h = '<div class="reader"><h2>' + esc(bname) + " " + ch + '</h2><div class="meta">' + esc(trName) + "</div>";
    verses.forEach((v) => {
      if(v.h != null){ if(v.h) h += '<div class="vh">' + esc(v.h) + "</div>"; return; }
      const on = hl && v.n >= hl[0] && v.n <= hl[1];
      h += '<p class="verse' + (on ? " hl" : "") + '" data-v="' + esc(v.n) + '"><sup>' + esc(v.n) + "</sup>" + esc(v.t) + '<button class="sh" title="Share this verse" aria-label="Share verse ' + esc(v.n) + '">' + ic("share") + "</button></p>";
    });
    out.innerHTML = h + '<p class="row"><button class="ghost" id="shCh">' + ic("share") + " Share this chapter link</button></p></div>";
    out.querySelectorAll(".verse .sh").forEach((b) => b.onclick = () => { const p = b.closest(".verse"); const n = p.dataset.v; const t = p.textContent.replace(/^\d+/, "").trim(); share(bname + " " + ch + ":" + n, "“" + t + "” — " + bname + " " + ch + ":" + n + " (" + trName.replace(/ \(.*$/, "") + ")", "bible:" + bname + " " + ch + ":" + n); });
    $("shCh").onclick = () => share(bname + " " + ch, bname + " " + ch + " (" + trName.replace(/ \(.*$/, "") + ")", "bible:" + bname + " " + ch);
    $("bibleNav").hidden = false; const first = out.querySelector(".hl"); if(first) first.scrollIntoView({ block:"center" });
    return true;
  }catch(e){
    out.innerHTML = '<div class="err">Couldn’t load ' + esc(bname) + " " + esc(ch) + '. That chapter may not exist, or the Bible source is unreachable right now. <a href="https://bible.usccb.org/bible" target="_blank" rel="noopener">Read it on USCCB ↗</a></div>'; return false;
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
  $("p-bible").innerHTML = '<h1>The Bible</h1><p class="lead">Read Scripture in the Douay-Rheims and other translations. Tap the share icon beside any verse to share it.</p>' +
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
      const d = await getJSON(DRB + "/api/search?q=" + encodeURIComponent(q) + "&limit=30"); const arr = Array.isArray(d) ? d : (d.results || d.verses || d.hits || []);
      if(!arr.length){ out.innerHTML = '<div class="empty">No verses found for “' + esc(q) + "”.</div>"; return; }
      out.innerHTML = arr.map((v) => '<button class="item" data-b="' + esc(v.book) + '" data-c="' + esc(v.chapter) + '" data-v="' + esc(v.verse) + '"><span><b>' + esc(v.book_title || titleize(String(v.book))) + " " + esc(v.chapter) + ":" + esc(v.verse) + "</b><small>" + esc(cleanText(v.text).slice(0, 220)) + '</small></span><span class="go">Open ' + ic("next") + "</span></button>").join("");
      out.querySelectorAll("button").forEach((b) => b.onclick = async () => { $("bibleTr").value = "drb"; await setSource("drb"); loadChapter(b.dataset.b, +b.dataset.c, [+b.dataset.v, +b.dataset.v]); $("bibleOut").scrollIntoView({ behavior:"smooth" }); });
    }catch(e){ out.innerHTML = '<div class="err">Search isn’t available right now. <button class="ghost" id="bibleWeb">Search the web instead</button></div>'; $("bibleWeb").onclick = () => siteSearchWeb("drbo.org", q); }
  };
  $("bibleSearchGo").onclick = doSearch; $("bibleSearch").addEventListener("keydown", (e) => { if(e.key === "Enter") doSearch(); });
  fillTranslations();
}
inits.bible = async (force, id, arg) => {
  if(!B.ready) B.ready = initBible(); await B.ready;
  if(arg){ const a = arg; await bibleRefGo(a, "hao:BSB"); }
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
  { id:"comp", name:"Compendium of the Catechism", short:"Compendium", kind:"link", about:"A short question-and-answer summary of the Catechism of the Catholic Church (2005).", src:"https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html", srcName:"Vatican", embed:"https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html" },
  { id:"trent", name:"Roman Catechism (Council of Trent)", short:"Trent", kind:"find", q:"Catechism of the Council of Trent Roman Catechism full text", about:"The catechism of the Council of Trent (1566), written for parish priests." },
  { id:"pius", name:"Catechism of St. Pius X", short:"Pius X", kind:"find", q:"Catechism of Saint Pius X full text", about:"A short, classic catechism issued in 1908." }
];
let catCur = "ccc"; const catState = { para:1, qaFilter:"", qaShown:60 };
function parseBaltimore(raw){
  let t = raw.replace(/\r/g, ""); const s = t.search(/\*\*\* ?START OF/i); if(s >= 0) t = t.slice(t.indexOf("\n", s) + 1); const e = t.search(/\*\*\* ?END OF/i); if(e >= 0) t = t.slice(0, e);
  const title = ((raw.match(/^Title:\s*(.+)$/m) || [])[1] || "").trim(); const items = []; let lesson = "";
  const re = /(?:^|\n)[ \t]*(?:(LESSON[^\n]*)|(?:(\d{1,3})\.\s*)?Q\.\s*([\s\S]*?)\n[ \t]*A\.\s*([\s\S]*?))(?=\n[ \t]*(?:\d{1,3}\.\s*)?Q\.|\n[ \t]*LESSON|\n\n\n|$)/g; let m, n = 0;
  while((m = re.exec(t))){ if(m[1]){ lesson = m[1].replace(/\s+/g, " ").trim(); continue; } n++; items.push({ n: m[2] || n, lesson, q: m[3].replace(/\s+/g, " ").trim(), a: m[4].replace(/\s+/g, " ").trim() }); }
  return { title, items, raw: t.trim() };
}
const loadBaltimore = (id) => memo("bal" + id, async () => parseBaltimore(await getText(GUT(CATS_SRC.find((s) => s.id === id).gut), { ms:25000 })));
function renderCatSources(){
  const w = $("catSources"); w.innerHTML = "";
  CATS_SRC.forEach((s) => { const b = document.createElement("button"); b.className = "chip"; b.textContent = s.short; b.setAttribute("aria-pressed", s.id === catCur ? "true" : "false"); b.onclick = () => { catCur = s.id; renderCatSources(); renderCatPanel(); }; w.append(b); });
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
  if(s.kind === "ccc"){
    h += '<div class="field"><button class="ghost" id="cccPrev" aria-label="Previous">' + ic("prev") + '</button><input class="f" style="max-width:110px" type="number" min="1" max="2865" id="cccNum" value="' + catState.para + '" aria-label="Paragraph number"><button class="ghost" id="cccNext" aria-label="Next">' + ic("next") + '</button><button class="primary" id="cccGo">Read paragraph</button></div>' +
      '<div class="field"><input class="f" id="cccWord" placeholder="Search the Catechism for a word or phrase" aria-label="Search the Catechism"><button class="ghost" id="cccWordGo">Search</button></div><div class="chips">' + srcButtons(s) + '<a class="chip" href="https://www.scborromeo.org/ccc.htm" target="_blank" rel="noopener">Browse by topic ↗</a></div><div id="catEmbed"></div></div><div id="cccOut" style="margin-top:14px"></div>';
    box.innerHTML = h; bindEmbed(s);
    const gon = () => readCCC(Math.min(2865, Math.max(1, +$("cccNum").value || 1)));
    $("cccGo").onclick = gon; $("cccNum").addEventListener("keydown", (e) => { if(e.key === "Enter") gon(); });
    $("cccPrev").onclick = () => { $("cccNum").value = Math.max(1, +$("cccNum").value - 1); gon(); }; $("cccNext").onclick = () => { $("cccNum").value = Math.min(2865, +$("cccNum").value + 1); gon(); };
    const word = () => { const q = $("cccWord").value.trim(); if(q) siteSearchWeb("vatican.va/content/catechism/en", q); }; $("cccWordGo").onclick = word; $("cccWord").addEventListener("keydown", (e) => { if(e.key === "Enter") word(); });
    readCCC(opt.para || catState.para); return;
  }
  h += '<div class="field"><input class="f" id="qaFilter" placeholder="Search this catechism…" value="' + esc(opt.filter || catState.qaFilter) + '" aria-label="Search this catechism"></div><div class="chips">' + srcButtons(s) + '</div><div id="catEmbed"></div></div><div id="qaOut" style="margin-top:14px"><div class="empty">Loading…</div></div>';
  box.innerHTML = h; bindEmbed(s);
  $("qaFilter").oninput = () => { catState.qaFilter = $("qaFilter").value; catState.qaShown = 60; drawQA(s.id); };
  if(opt.filter) catState.qaFilter = opt.filter;
  try{ await loadBaltimore(s.id); drawQA(s.id); }catch(e){ $("qaOut").innerHTML = '<div class="err">Couldn’t load this catechism right now. Use “Show the full text here” or “Open on ' + esc(s.srcName) + "”.</div>"; }
}
function hilite(text, q){ const t = esc(text); if(!q) return t; return t.replace(new RegExp("(" + esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); }
async function drawQA(id){
  const d = await loadBaltimore(id); const out = $("qaOut"); if(!out) return; const q = catState.qaFilter.trim().toLowerCase();
  if(d.items.length < 10){ out.innerHTML = '<div class="reader"><div class="meta">' + esc(d.title) + '</div><div class="para">' + hilite(d.raw.slice(0, 60000), q) + "</div></div>"; return; }
  const rows = d.items.filter((x) => !q || (x.q + " " + x.a + " " + x.lesson).toLowerCase().indexOf(q) >= 0);
  let h = '<div class="reader"><div class="meta">' + esc(d.title || "") + " · " + rows.length + " question" + (rows.length === 1 ? "" : "s") + "</div>", last = "";
  rows.slice(0, catState.qaShown).forEach((x, i) => { if(x.lesson && x.lesson !== last){ h += '<div class="vh">' + esc(x.lesson) + "</div>"; last = x.lesson; } h += '<div class="qa"><div class="q"><span class="n">' + esc(x.n) + "</span>" + hilite(x.q, q) + '</div><div class="a">' + hilite(x.a, q) + '</div><button class="ghost" style="margin-top:6px" data-sh="' + i + '">' + ic("share") + " Share</button></div>"; });
  if(!rows.length) h += '<div class="empty">No questions match.</div>';
  h += "</div>"; if(rows.length > catState.qaShown) h += '<p><button class="ghost" id="qaMore">Show more</button></p>';
  out.innerHTML = h;
  out.querySelectorAll("[data-sh]").forEach((b) => b.onclick = () => { const x = rows[+b.dataset.sh]; const nm = CATS_SRC.find((s) => s.id === id).name; share(nm + " — Q" + x.n, "Q. " + x.q + "\nA. " + x.a + "\n— " + nm + ", question " + x.n, "catechism"); });
  const more = $("qaMore"); if(more) more.onclick = () => { catState.qaShown += 60; drawQA(id); };
}
async function readCCC(n){
  catState.para = n; const out = $("cccOut"); if(!out) return; out.innerHTML = '<div class="empty">Loading paragraph ' + n + "…</div>";
  try{
    const html = await getText("https://www.scborromeo.org/ccc/para/" + n + ".htm");
    const doc = new DOMParser().parseFromString(html, "text/html"); doc.querySelectorAll("script,style,nav,header,footer,a[href*='ccc.htm']").forEach((e) => e.remove());
    let txt = [...doc.querySelectorAll("p")].map((p) => p.textContent.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n\n");
    if(!txt) txt = (doc.body.textContent || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim(); if(!txt) throw new Error("empty");
    out.innerHTML = '<div class="reader"><div class="meta">Catechism of the Catholic Church · paragraph ' + n + '</div><div class="para">' + esc(txt) + '</div><p class="row"><button class="ghost" id="cccShare">' + ic("share") + " Share this paragraph</button></p></div>";
    $("cccShare").onclick = () => share("CCC " + n, "“" + txt.replace(/\s+/g, " ").slice(0, 900) + "” — Catechism of the Catholic Church, §" + n, "ccc:" + n);
  }catch(e){ out.innerHTML = '<div class="err">Couldn’t load paragraph ' + n + ' right now. <a href="https://www.scborromeo.org/ccc/para/' + n + '.htm" target="_blank" rel="noopener">Open it on the source ↗</a> or use “Show the full text here”.</div>'; }
}
inits.catechism = (force, id, arg) => {
  const root = $("p-catechism");
  if(!root.dataset.ok){ root.dataset.ok = 1; root.innerHTML = '<h1>Catechisms</h1><p class="lead">The Catechism of the Catholic Church, the Baltimore Catechisms and more. Tap Share on a paragraph or answer to send it.</p><div class="chips" id="catSources"></div><div id="catPanel"></div>'; }
  if(id === "ccc" && arg){ catCur = "ccc"; catState.para = +arg || 1; renderCatSources(); renderCatPanel({ para:+arg }); return; }
  if(CAT_Q){ catCur = "bal2"; const q = CAT_Q; CAT_Q = ""; renderCatSources(); renderCatPanel({ filter:q }); return; }
  if(!$("catPanel").innerHTML){ renderCatSources(); renderCatPanel(); }
};

/* ---------- Prayers ---------- */
const FE = "https://www.fisheaters.com/";
const PR = { src:"built", q:"", lang:"en", open:null, fe:null };
const PRAYER_LINKS = [
  ["USCCB — Prayers","https://www.usccb.org/prayers","Prayers for every occasion"],["EWTN — Devotions & Prayers","https://www.ewtn.com/catholicism/devotions","Rosary, chaplets and novenas"],
  ["Vatican — Compendium prayers","https://www.vatican.va/archive/ENG0015/__P7C.HTM","Prayers from the Catechism"],["New Advent — Prayers","https://www.newadvent.org/prayers/","Classic prayers"],
  ["Divinum Officium","https://www.divinumofficium.com","The Divine Office, 1962 and other rubrics"],["Hallow","https://hallow.com","Prayer app"]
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
  return '<div class="reader" style="margin-bottom:14px" id="pr-' + p.id + '"><h2>' + esc(p.t) + "</h2>" + (p.la ? '<div class="chips"><button class="chip" data-l="en" aria-pressed="' + !la + '">English</button><button class="chip" data-l="la" aria-pressed="' + !!la + '">Latin</button></div>' : "") + '<div class="para">' + esc(text) + '</div><p class="row"><button class="ghost" data-sh="' + p.id + '">' + ic("share") + ' Share</button><button class="ghost" data-cp="' + p.id + '">' + ic("copy") + " Copy</button></p></div>";
}
function drawPrayers(){
  const root = $("p-prayers"); const f = S.show;
  let body = "";
  if(PR.src === "built"){
    const q = PR.q.toLowerCase(); const list = PRAYERS.filter((p) => !q || (p.t + " " + p.en + " " + (p.tags || "")).toLowerCase().includes(q));
    body = list.length ? (PR.open ? list.filter((p) => p.id === PR.open) : list.slice(0, 40)).map(prayerCard).join("") + (PR.open ? '<p><button class="ghost" id="allPr">Show all prayers</button></p>' : "") : '<div class="empty">No prayers match.</div>';
  } else if(PR.src === "fe"){
    body = '<div id="feBox"><div class="empty">Loading prayers from FishEaters…</div></div>';
  } else body = '<div class="list">' + PRAYER_LINKS.map((l) => '<a class="item" href="' + l[1] + '" target="_blank" rel="noopener"><span><b>' + l[0] + "</b><small>" + l[2] + '</small></span><span class="go">Open ' + ic("external") + "</span></a>").join("") + '</div><p class="field"><input class="f" id="prWeb" placeholder="Search the web for a prayer…"><button class="ghost" id="prWebGo">Search</button></p>';
  root.innerHTML = '<h1>Prayers</h1><p class="lead">Classic Catholic prayers — a built-in library that works offline, FishEaters (the main source), and links to more.</p>' +
    '<div class="chips"><button class="chip" data-s="built" aria-pressed="' + (PR.src === "built") + '">Built-in library</button><button class="chip" data-s="fe" aria-pressed="' + (PR.src === "fe") + '">FishEaters</button><button class="chip" data-s="more" aria-pressed="' + (PR.src === "more") + '">More sources</button></div>' +
    (PR.src !== "more" ? '<div class="field"><input class="f" id="prQ" placeholder="Find a prayer (Hail Mary, rosary, Mary, Latin…)" value="' + esc(PR.q) + '"></div>' : "") + body;
  root.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { PR.src = b.dataset.s; PR.open = null; drawPrayers(); });
  if($("prQ")) $("prQ").oninput = () => { PR.q = $("prQ").value; PR.open = null; const pos = $("prQ").selectionStart; if(PR.src === "built") drawPrayers(); else drawFE(); const e = $("prQ"); if(e){ e.focus(); e.setSelectionRange(pos, pos); } };
  root.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { PR.lang = b.dataset.l; drawPrayers(); });
  root.querySelectorAll("[data-sh]").forEach((b) => b.onclick = () => { const p = PRAYERS.find((x) => x.id === b.dataset.sh); share(p.t, p.t + "\n\n" + (PR.lang === "la" && p.la ? p.la : p.en), "prayer:" + p.id); });
  root.querySelectorAll("[data-cp]").forEach((b) => b.onclick = async () => { const p = PRAYERS.find((x) => x.id === b.dataset.cp); try{ await navigator.clipboard.writeText(p.t + "\n\n" + (PR.lang === "la" && p.la ? p.la : p.en)); toast("Copied"); }catch(e){} });
  if($("allPr")) $("allPr").onclick = () => { PR.open = null; drawPrayers(); };
  if($("prWebGo")) $("prWebGo").onclick = () => { const v = $("prWeb").value.trim(); if(v) webSearch(v + " Catholic prayer"); };
  if(PR.src === "fe") drawFE();
}
async function drawFE(){
  const box = $("feBox"); if(!box) return;
  if(isMuted(FE)){ box.innerHTML = '<div class="note">FishEaters is muted in the Catholic Hub. Unmute it there to use it here.</div>'; return; }
  try{
    const items = await loadFEPrayers(); const q = PR.q.toLowerCase(); const list = items.filter((x) => !q || x.t.toLowerCase().includes(q));
    if(PR.feOpen){ const x = items.find((y) => y.id === PR.feOpen); if(x){ box.innerHTML = '<p><button class="ghost" id="feBack">' + ic("prev") + ' All FishEaters prayers</button></p><div class="reader"><h2>' + esc(x.t) + "</h2>" + x.html + '<p class="meta">Source: <a href="' + FE + "prayers.html#" + esc(x.id) + '" target="_blank" rel="noopener">FishEaters ↗</a> — shown here for reading; all rights remain with the site.</p><p><button class="ghost" id="feSh">' + ic("share") + " Share</button></p></div>"; $("feBack").onclick = () => { PR.feOpen = null; drawFE(); }; $("feSh").onclick = () => share(x.t, x.t + " — FishEaters", ""); return; } }
    box.innerHTML = list.length ? '<div class="list">' + list.map((x) => '<button class="item" data-id="' + esc(x.id) + '"><span><b>' + esc(x.t) + '</b></span><span class="go">Read ' + ic("next") + "</span></button>").join("") + "</div>" : '<div class="empty">No FishEaters prayers match.</div>';
    box.querySelectorAll("[data-id]").forEach((b) => b.onclick = () => { PR.feOpen = b.dataset.id; drawFE(); window.scrollTo(0, 0); });
  }catch(e){ box.innerHTML = '<div class="err">Couldn’t load FishEaters from here right now (sites often block direct reading). <a href="' + FE + 'prayers.html" target="_blank" rel="noopener">Open FishEaters prayers ↗</a> — the built-in library works offline.</div>'; }
}
inits.prayers = (force, id, arg) => { if(id === "prayer" && arg){ PR.src = "built"; PR.open = arg; PR.q = ""; } if(force !== true || !$("p-prayers").innerHTML || id === "prayer") drawPrayers(); };
