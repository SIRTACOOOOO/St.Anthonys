/* ---------- Mass Finder + Latin Mass Finder ----------
   Mass Finder: geocodes a ZIP/city (Nominatim) and lists Catholic churches near it (Overpass / OpenStreetMap)
   with website, phone, directions and any Mass times volunteers have tagged. Results are cached on the device
   and only fetched when the button is pressed, so public servers are never hammered.
   Latin Mass Finder: latinmass.com publishes its map through MapMe (no data feed), so we embed/link it and
   add other directories. */
const MF = { last:null };
const NOM = "https://nominatim.openstreetmap.org/search";
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const MILE = 1609.34;
const gmaps = (q) => "https://www.google.com/maps/search/" + encodeURIComponent(q);
const gsearch = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q);
function cget(k, maxAge){ try{ const v = JSON.parse(load("sa_c_" + k) || "null"); if(v && Date.now() - v.t < maxAge) return v.d; }catch(e){} return null; }
function cput(k, d){ try{ store("sa_c_" + k, JSON.stringify({ t:Date.now(), d:d })); }catch(e){} }
let lastCall = 0;
async function politeJSON(url, opt){
  const wait = 1100 - (Date.now() - lastCall); if(wait > 0) await new Promise((r) => setTimeout(r, wait)); lastCall = Date.now();
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
  try{ const r = await fetch(url, Object.assign({ signal:ctl.signal }, opt || {})); if(r.status === 429 || r.status === 504) throw new Error("busy"); if(!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
  finally{ clearTimeout(t); }
}
async function geocode(q){
  const key = "geo_" + q.toLowerCase(); const hit = cget(key, 30 * 864e5); if(hit) return hit;
  const d = await politeJSON(NOM + "?format=json&limit=1&countrycodes=us,ca,gb,ie,au,nz,ph,mx&q=" + encodeURIComponent(q));
  if(!d.length) throw new Error("nf"); const g = { lat:+d[0].lat, lon:+d[0].lon, name:d[0].display_name }; cput(key, g); return g;
}
async function overpass(lat, lon, r){
  const key = "op_" + lat.toFixed(2) + "_" + lon.toFixed(2) + "_" + r; const hit = cget(key, 12 * 36e5); if(hit) return hit;
  const body = '[out:json][timeout:25];nwr(around:' + r + ',' + lat + ',' + lon + ')["amenity"="place_of_worship"]["religion"="christian"]["denomination"~"catholic",i];out center tags 120;';
  let err = null;
  for(const ep of OVERPASS){ try{ const d = await politeJSON(ep, { method:"POST", body:"data=" + encodeURIComponent(body), headers:{ "Content-Type":"application/x-www-form-urlencoded" } }); cput(key, d.elements || []); return d.elements || []; }catch(e){ err = e; } }
  throw err || new Error("busy");
}
const dist = (a, b, c, d) => { const R = 3958.8, rad = Math.PI / 180, dl = (c - a) * rad, dn = (d - b) * rad; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
function churchCard(e, lat, lon){
  const t = e.tags || {}; const la = e.lat != null ? e.lat : e.center && e.center.lat, lo = e.lon != null ? e.lon : e.center && e.center.lon;
  const site = t.website || t["contact:website"] || t.url || ""; const phone = t.phone || t["contact:phone"] || "";
  const addr = [[t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), t["addr:city"], t["addr:state"], t["addr:postcode"]].filter(Boolean).join(", ");
  const times = t.service_times || t["service_times:mass"] || ""; const hours = t.opening_hours || "";
  const safeSite = safeUrl(site);
  return '<div class="card"><h3>' + esc(t.name || "Catholic church") + '</h3><div class="meta">' + (la != null ? dist(lat, lon, la, lo).toFixed(1) + " mi" : "") + (addr ? " · " + esc(addr) : "") + "</div>" +
    (times ? '<p><b>Mass times:</b> ' + esc(times) + '</p>' : "") + (hours ? '<p><b>Hours:</b> ' + esc(hours) + '</p>' : "") + (!times && !hours ? '<p class="meta">No hours are listed for this church. Check its website or bulletin.</p>' : "") +
    '<div class="row" style="flex-wrap:wrap">' + (safeSite ? '<a class="primary" target="_blank" rel="noopener" href="' + esc(safeSite) + '">' + ic("external") + " Website &amp; Mass times</a>" : '<a class="ghost" target="_blank" rel="noopener" href="' + esc(gsearch((t.name || "Catholic church") + " " + (addr || "") + " Mass times")) + '">' + ic("search") + " Find website</a>") +
    (phone ? '<a class="ghost" href="tel:' + esc(phone.replace(/[^\d+]/g, "")) + '">' + esc(phone) + "</a>" : "") +
    (la != null ? '<a class="ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + la + "," + lo + '">Directions ' + ic("external") + "</a>" : "") + "</div></div>";
}
let LEAF = null;
function loadLeaflet(){
  if(window.L && window.L.map) return Promise.resolve(window.L);
  if(LEAF) return LEAF;
  LEAF = new Promise((ok, no) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.appendChild(css);
    const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"; s.onload = () => (window.L && window.L.map ? ok(window.L) : no(new Error("leaflet"))); s.onerror = () => { LEAF = null; no(new Error("leaflet")); }; document.head.appendChild(s);
  });
  return LEAF;
}
let LMAPOBJ = null;
async function drawOwnMap(lat, lon, items){
  const box = $("mfMap"); if(!box) return; const o = $("mfOpen"); if(o) o.href = USCCB(lat, lon);
  box.innerHTML = '<div id="lmap" style="height:min(60vh,460px);min-height:300px;border:1px solid var(--line);border-radius:12px;margin:10px 0"></div><p class="meta" style="margin-top:-4px">Map: © OpenStreetMap contributors. Pins: <b style="color:#b8913f">gold</b> = parishes with Mass times (MassTimes.org, the data the USCCB uses), <b style="color:#2d5a50">green</b> = Catholic churches from OpenStreetMap.</p>';
  let L; try{ L = await loadLeaflet(); }catch(e){ box.innerHTML = '<div class="note">The map couldn’t load. The list below still works, and the USCCB map opens with the button above.</div>'; return; }
  if(LMAPOBJ){ try{ LMAPOBJ.remove(); }catch(e){} LMAPOBJ = null; }
  const mp = LMAPOBJ = L.map("lmap", { scrollWheelZoom:false }).setView([lat, lon], 12);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom:19, attribution:"© OpenStreetMap" }).addTo(mp);
  const dot = (c) => L.divIcon({ className:"", html:'<span style="display:block;width:16px;height:16px;border-radius:50%;background:' + c + ';border:2px solid #fff;box-shadow:0 0 4px #0008"></span>', iconSize:[16, 16], iconAnchor:[8, 8], popupAnchor:[0, -8] });
  L.circleMarker([lat, lon], { radius:7, color:"#fff", weight:2, fillColor:"#3b6cc0", fillOpacity:1 }).addTo(mp).bindPopup("You are here");
  const pts = [[lat, lon]]; const pos = (e) => e.lat != null ? e : e.center;
  (items || []).forEach((e) => { const p = pos(e); if(!p) return; pts.push([p.lat, p.lon]); const t = e.tags || {}; const nm = t.name || "Catholic church", city = t["addr:city"] || "", tm = t["service_times:mass"] || t.service_times || "", hr = t.opening_hours || "", web = safeUrl(t.website || t["contact:website"] || ""), q1 = nm + " " + city;
    L.marker([p.lat, p.lon], { icon:dot("#2d5a50") }).addTo(mp).bindPopup("<b>" + esc(nm) + "</b>" + (t["addr:street"] ? "<br>" + esc((t["addr:housenumber"] || "") + " " + t["addr:street"] + (city ? ", " + city : "")) : "") + (tm ? "<br><br><b>Mass:</b> " + esc(tm) : "") + (hr ? "<br><b>Hours:</b> " + esc(hr) : "") + (!tm && !hr ? '<br><span style="opacity:.75">No times saved for this church.</span>' : "") +
      '<br><br>' + (web ? '<a target="_blank" rel="noopener" href="' + esc(web) + '">Website ↗</a> · ' : "") + '<a target="_blank" rel="noopener" href="' + esc(gsearch(q1 + " Mass times confession adoration")) + '">Find times ↗</a> · <a target="_blank" rel="noopener" href="https://www.discovermass.com/?s=' + encodeURIComponent(q1) + '">Discover Mass ↗</a><br><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + p.lat + "," + p.lon + '">Directions ↗</a>'); });
  if(pts.length > 1) mp.fitBounds(pts, { padding:[30, 30], maxZoom:15 });
  if(window.liveChurches){ try{ const rows = await window.liveChurches(lat, lon); if(LMAPOBJ !== mp) return; const gold = rows.filter((r) => r.la || r.lo); if(!gold.length){ const lg = box.querySelector("p.meta"); if(lg) lg.insertAdjacentHTML("beforeend", " <i>The MassTimes.org parish data didn’t load" + (window.liveWhy ? " (" + window.liveWhy + ")" : "") + ", so only green pins show. The MassTimes.org map is the first button above; tap a green pin for links to look up times.</i>"); } gold.forEach((r) => { const times = r.sv.slice(0, 12).map((s) => esc((s.day ? s.day + " " : "") + s.t + (s.kind && s.kind !== "mass" ? " (" + s.kind + ")" : ""))).join("<br>"); L.marker([r.la, r.lo], { icon:dot("#b8913f"), zIndexOffset:500 }).addTo(mp).bindPopup("<b>" + esc(r.name) + "</b>" + (r.addr ? "<br>" + esc(r.addr) : "") + (times ? "<br><br>" + times : "") + (r.url ? '<br><a target="_blank" rel="noopener" href="' + esc(safeUrl(r.url)) + '">Website ↗</a>' : "")); pts.push([r.la, r.lo]); }); }catch(e){} }
}
let LASTM = { lat:null, lon:null, items:[] }, MTPINS = { lat:null, lon:null, rows:[], ready:false };
const mapNote = () => '<p class="meta" style="margin:6px 0 0">Map © OpenStreetMap contributors. Churches, pins and times come from MassTimes.org. <a target="_blank" rel="noopener" href="' + MT_URL() + '">Open MassTimes.org ' + ic("external") + "</a></p>";
async function renderPins(){
  const holder = $("lmap"); if(!holder || MTPINS.lat == null) return;
  let L; try{ L = await loadLeaflet(); }catch(e){ holder.outerHTML = '<div class="note" style="margin-top:10px">The map couldn’t load. The list below still shows every church and its times.</div>'; return; }
  if(LMAPOBJ){ try{ LMAPOBJ.remove(); }catch(e){} LMAPOBJ = null; }
  const mp = LMAPOBJ = L.map("lmap", { scrollWheelZoom:false }).setView([MTPINS.lat, MTPINS.lon], 12);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom:19, attribution:"© OpenStreetMap" }).addTo(mp);
  const dot = (c) => L.divIcon({ className:"", html:'<span style="display:block;width:16px;height:16px;border-radius:50%;background:' + c + ';border:2px solid #fff;box-shadow:0 0 4px #0008"></span>', iconSize:[16, 16], iconAnchor:[8, 8], popupAnchor:[0, -8] });
  L.circleMarker([MTPINS.lat, MTPINS.lon], { radius:7, color:"#fff", weight:2, fillColor:"#3b6cc0", fillOpacity:1 }).addTo(mp).bindPopup("You are here");
  const pts = [[MTPINS.lat, MTPINS.lon]];
  MTPINS.rows.forEach((r) => { if(!(r.la || r.lo)) return; pts.push([r.la, r.lo]); L.marker([r.la, r.lo], { icon:dot("#b8913f") }).addTo(mp).bindPopup('<b>' + esc(r.name) + "</b>" + (r.addr ? "<br>" + esc(r.addr) : "") + (r.html || ""), { maxHeight:260, minWidth:200 }); });
  if(pts.length > 1) mp.fitBounds(pts.slice(0, 12), { padding:[30, 30], maxZoom:15 });
  setTimeout(() => { try{ mp.invalidateSize(); }catch(e){} }, 150);
}
window.mtPins = (lat, lon, rows) => { MTPINS = { lat, lon, rows:rows || [], ready:true }; const d = $("mapDet"); const note = $("lmapNote"); if(note){ if(rows && rows.length) note.hidden = true; else note.textContent = "MassTimes.org didn’t return any churches for this search, so there are no pins."; } if(d && d.open) renderPins(); };
function showMap(lat, lon){
  LASTM = { lat, lon, items:[] }; const box = $("mfMap"); if(!box) return;
  if(lat != null){ MFK.lat = lat; MFK.lon = lon; MTPINS = { lat, lon, rows:[], ready:false }; }
  const wasOpen = !!(box.querySelector("details") && box.querySelector("details").open);
  box.innerHTML = '<details id="mapDet" style="margin-top:12px"' + (wasOpen ? " open" : "") + '><summary style="cursor:pointer;font-weight:600">Show the map</summary><div id="lmap" style="height:min(60vh,460px);min-height:300px;border:1px solid var(--line);border-radius:12px;margin:10px 0"></div>' + (lat == null ? '<div class="note" id="lmapNote">Search for a place or use your location to see churches on the map.</div>' : '<div class="meta" id="lmapNote">Loading churches…</div>') + mapNote() + "</details>";
  const d = $("mapDet"); d.addEventListener("toggle", () => { if(d.open && MTPINS.lat != null){ renderPins(); } });
  if(wasOpen && MTPINS.lat != null) renderPins();
}
const safeUrl = (s) => { s = String(s || "").trim(); if(!s) return ""; if(!/^https?:\/\//i.test(s)) s = "https://" + s.replace(/^\/+/, ""); try{ const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : ""; }catch(e){ return ""; } };
function wireMT(){ const b = $("mtShow"); if(b) b.onclick = () => { $("mtBox").innerHTML = '<iframe src="' + MT_URL() + '" title="MassTimes.org" loading="lazy" referrerpolicy="no-referrer" style="width:100%;height:560px;border:1px solid var(--line);border-radius:12px;margin-top:12px"></iframe>'; b.hidden = true; }; }
async function runFinder(lat, lon, label, q){
  const out = $("mfOut"); const miles = Math.min(200, Math.max(1, Math.round(+($("mfR") ? $("mfR").value : 25) || 25))); MFK.miles = miles; out.innerHTML = '<div class="empty">Looking for Catholic churches near you…</div>';
  try{
    const els = (await overpass(lat, lon, Math.round(miles * MILE))).filter((e) => e.tags && e.tags.name);
    const pos = (e) => e.lat != null ? e : e.center; els.sort((a, b) => dist(lat, lon, pos(a).lat, pos(a).lon) - dist(lat, lon, pos(b).lat, pos(b).lon));
    const shown = els.slice(0, 40); showMap(lat, lon, shown);
    const withTimes = els.filter((e) => e.tags.service_times || e.tags["service_times:mass"] || e.tags.opening_hours).length;
    out.innerHTML = '<div id="osmFallback" hidden><p class="meta">' + els.length + " Catholic churches within " + miles + " mi of " + esc(String(label || "").split(",").slice(0, 3).join(",")) + (withTimes ? " · " + withTimes + " with hours listed" : "") + '. Hours come from OpenStreetMap volunteers and may be missing or out of date, so always confirm on the parish website.</p>' +
      (els.length ? shown.map((e) => churchCard(e, lat, lon)).join("") : '<div class="empty">Nothing found in that radius. Try a larger distance, or use the directories below.</div>') + '</div>' + dirCards(q || label || ""); wireMT();
  }catch(e){
    showMap(lat, lon, []);
    out.innerHTML = '<div class="err">The free map servers are busy right now (they limit how often they can be asked). Wait a minute and try again. The links below work meanwhile.</div>' + dirCards(q || label || ""); wireMT();
  }
}
const MFK = { v:"mass", lat:null, lon:null, miles:25 };
const MT_URL = () => "https://masstimes.org/" + (MFK.lat != null ? "map?lat=" + (+MFK.lat).toFixed(6) + "&lng=" + (+MFK.lon).toFixed(6) : "");
function dirCards(q){
  const near = q || "me", k = MFK.v;
  const what = k === "confession" ? "Confession times" : k === "adoration" ? "Eucharistic adoration" : "Mass times";
  const L = [["MassTimes.org — Mass, Confession and Adoration" + (MFK.lat != null ? " near your search" : ""), MT_URL()], ["Discover Mass", "https://www.discovermass.com/"], ["Catholic Church Times — Mass and Confession schedules", "https://catholicchurchtimes.com/catholic-church-near-me"], ["CatholicMassTime.org", "https://www.catholicmasstime.org/"], ["Find a Mass", "https://www.findamass.org/"], ["USCCB Mass times", "https://www.usccb.org/mass-times"], ["Reverent Catholic Mass — map of reverent parishes and Latin Masses", "https://reverentcatholicmass.com/map"], ["Google Maps: Catholic " + what.toLowerCase() + " near " + near, gmaps("Catholic church " + what.toLowerCase() + " near " + near)], ["Search the web: " + what.toLowerCase() + " near " + near, gsearch("Catholic " + what.toLowerCase() + " near " + near)]];
  if(k === "adoration") L.push(["Perpetual adoration chapels (web search)", gsearch("perpetual Eucharistic adoration chapel near " + near)]);
  return '<h2 style="margin-top:22px">More ways to find ' + (k === "mass" ? "Mass" : what.toLowerCase()) + '</h2><div class="list">' + L.map((x) => '<a class="item" target="_blank" rel="noopener" href="' + esc(x[1]) + '"><span><b>' + esc(x[0]) + '</b></span><span class="go">' + ic("external") + "</span></a>").join("") + "</div>" +
    '<div class="card" style="margin-top:14px"><h3>MassTimes.org here</h3><p class="meta">MassTimes.org has no public data feed, so its times can’t be copied onto this page. You can try showing it inside the page; if it stays blank, the site doesn’t allow that, so use the link above.</p><button class="ghost" id="mtShow">Show MassTimes.org here</button><div id="mtBox"></div></div>';
}
const USCCB = (lat, lon) => "https://www.usccb.org/mass-times" + (lat != null ? "?lat=" + (+lat).toFixed(7) + "&lon=" + (+lon).toFixed(7) : "");
const LMAP = "https://viewer.mapme.com/tradvillage";
const frameHTML = (url, title, note) => '<iframe src="' + esc(url) + '" title="' + esc(title) + '" loading="lazy" referrerpolicy="no-referrer" style="width:100%;height:560px;border:1px solid var(--line);border-radius:12px;margin-top:12px"></iframe><p class="meta">' + note + "</p>";
inits.mass = (force, id, arg) => {
  const root = $("p-mass"); const want = (arg === "latin" || id === "latinmass") ? "latin" : (arg === "east" ? "east" : arg === "parish" ? "parish" : (kind() === "ec" ? "east" : kind() === "ef" ? "latin" : (load("sa_massTab") || "parish")));
  if(root.dataset.f !== "1"){ root.dataset.f = "1"; mountMass(root); }
  setMassTab(want, root);
};
function mountMass(root){
  root.innerHTML = '<h1>Find a Church</h1><p class="lead">Find a Catholic church near you, with Mass, Confession and Adoration times and links to parish websites.</p>' +
    '<div class="chips" role="tablist" id="massTabs"><button class="chip" role="tab" data-t="parish">Parish Mass</button><button class="chip" role="tab" data-t="latin">Traditional Latin Mass</button><button class="chip" role="tab" data-t="east">Eastern Catholic</button></div>' +
    '<div id="massParish"></div><div id="massLatin"></div><div id="massEast"></div>';
  root.querySelectorAll("#massTabs [data-t]").forEach((b) => b.onclick = () => { history.replaceState(null, "", "#mass:" + b.dataset.t); setMassTab(b.dataset.t, root); });
  const P = $("massParish");
  P.innerHTML = '<form class="card row" id="mfForm" style="flex-wrap:wrap"><input class="f" id="mfQ" placeholder="ZIP code, city or address" style="flex:1;min-width:200px" aria-label="Location"><label class="row" style="gap:6px;align-items:center;margin:0"><input class="f" id="mfR" type="number" inputmode="numeric" min="1" max="200" step="1" value="25" aria-label="Distance in miles" style="width:5.5em"><span class="meta" style="margin:0">miles</span></label><button class="primary" type="submit">' + ic("search") + ' Find churches</button><button class="ghost" type="button" id="mfGeo">Use my location</button></form>' +
    '<div id="mfMap"></div><div id="liveBox"></div><div id="mfOut" style="margin-top:14px"></div>';  P.querySelectorAll("#mfKind [data-k]").forEach((b) => b.onclick = () => { MFK.v = b.dataset.k; P.querySelectorAll("#mfKind [data-k]").forEach((x) => x.setAttribute("aria-pressed", x === b)); const q = $("mfQ").value.trim(); $("mfOut").querySelectorAll("h2").forEach((h) => { if(/^More ways/.test(h.textContent)){ let n = h; const rm = []; while(n){ rm.push(n); n = n.nextElementSibling; } const tmp = document.createElement("div"); tmp.innerHTML = dirCards(q); rm.forEach((x) => x.remove()); [...tmp.children].forEach((x) => $("mfOut").appendChild(x)); } }); wireMT(); });
  const place = (lat, lon, label, q) => runFinder(lat, lon, label, q);
  $("mfForm").onsubmit = async (e) => { e.preventDefault(); const q = $("mfQ").value.trim(); if(!q) return; $("mfOut").innerHTML = '<div class="empty">Finding that place…</div>'; try{ const g = await geocode(q); await place(g.lat, g.lon, g.name, q); }catch(er){ $("mfOut").innerHTML = '<div class="err">' + (er.message === "nf" ? "Couldn’t find that place. Try a ZIP code or “City, State”." : "The place-lookup service is busy. Try again in a minute.") + "</div>" + dirCards(q); wireMT(); } };
  $("mfGeo").onclick = () => { if(!navigator.geolocation){ toast("Location isn’t available here"); return; } navigator.geolocation.getCurrentPosition((p) => { $("mfQ").value = p.coords.latitude.toFixed(4) + ", " + p.coords.longitude.toFixed(4); place(p.coords.latitude, p.coords.longitude, "your location"); }, () => toast("Couldn’t get your location"), { timeout:10000 }); };
  showMap(null, null, []); $("mfOut").innerHTML = dirCards(""); wireMT();
  const EA = $("massEast"); const edraw = (q) => { const near = q || "me"; const X = [["Google Maps: Melkite Greek Catholic church near " + near, gmaps("Melkite Greek Catholic church near " + near)], ["Web: Melkite parish and Divine Liturgy times near " + near, gsearch("Melkite Greek Catholic parish Divine Liturgy times near " + near)], ["Google Maps: Byzantine / Eastern Catholic church near " + near, gmaps("Byzantine Catholic church near " + near)], ["Web: Eastern Catholic Divine Liturgy times near " + near, gsearch("Eastern Catholic Divine Liturgy times near " + near)], ["Web: Ruthenian or Ukrainian Greek Catholic parish near " + near, gsearch("Ruthenian OR Ukrainian Greek Catholic parish near " + near)], ["Web: Melkite or Maronite parish near " + near, gsearch("Melkite OR Maronite Catholic parish near " + near)], ["Web: Syro-Malabar or Chaldean parish near " + near, gsearch("Syro-Malabar OR Chaldean OR Syriac Catholic parish near " + near)], ["MassTimes.org", MT_URL()], ["Discover Mass", "https://www.discovermass.com/"]]; $("eaOut").innerHTML = '<h2 style="margin-top:18px">' + (q ? "Search near " + esc(q) : "Find an Eastern Catholic parish") + '</h2><div class="list">' + X.map((x) => '<a class="item" target="_blank" rel="noopener" href="' + esc(x[1]) + '"><span><b>' + esc(x[0]) + '</b></span><span class="go">' + ic("external") + "</span></a>").join("") + "</div>"; };
  EA.innerHTML = '<div class="card"><h3>Melkite and Eastern Catholic Divine Liturgy</h3><p class="meta">The Eastern Catholic Churches (Byzantine, Alexandrian, Antiochene, Chaldean and Armenian traditions) are in full communion with the Pope and celebrate the Divine Liturgy in their own rites. Catholics may fulfil their Sunday obligation at any Catholic Divine Liturgy. Nearby Eastern parishes also show up in the Parish Mass finder when OpenStreetMap marks them as Catholic.</p></div><form class="card row" id="eaForm" style="flex-wrap:wrap;margin-top:14px"><input class="f" id="eaQ" placeholder="ZIP code or city" style="flex:1;min-width:200px" aria-label="Location"><button class="primary" type="submit">' + ic("search") + ' Search nearby</button></form><div id="eaOut"></div>';
  $("eaForm").onsubmit = (e) => { e.preventDefault(); edraw($("eaQ").value.trim()); }; edraw("");
  const L = $("massLatin");
  L.innerHTML = '<div class="card"><h3>Latin Mass map — latinmass.com</h3><p class="meta">The most complete map of Traditional Latin Masses, kept by Latin Mass Magazine. Click a pin for the parish, Mass times and a link to its website.</p><div class="row" style="flex-wrap:wrap"><a class="primary" target="_blank" rel="noopener" href="' + LMAP + '">' + ic("external") + ' Open the map</a><a class="ghost" target="_blank" rel="noopener" href="https://www.latinmass.com/find-latin-mass">latinmass.com page ' + ic("external") + '</a><a class="ghost" target="_blank" rel="noopener" href="https://www.latinmass.com/map-update">Submit a correction</a></div>' + frameHTML(LMAP, "Latin Mass map", "If the map stays blank, the site doesn’t allow embedding — use “Open the map”.") + '</div>' +
    '<form class="card row" id="lmForm" style="flex-wrap:wrap;margin-top:14px"><input class="f" id="lmQ" placeholder="ZIP code or city" style="flex:1;min-width:200px" aria-label="Location"><button class="primary" type="submit">' + ic("search") + ' Search nearby</button></form><div id="lmOut"></div>' +
    '<div class="note" style="margin-top:12px">latinmass.com doesn’t offer a data feed, so its Mass times can’t be copied onto this page. Use the map for times and parish links; the search buttons open Google Maps and the web for your area.</div>';
  const draw = (q) => { const near = q || "me"; const X = [["Google Maps: Latin Mass near " + near, gmaps("Traditional Latin Mass near " + near)], ["Web: Traditional Latin Mass times near " + near, gsearch("Traditional Latin Mass times near " + near)], ["Web: FSSP / ICKSP parishes near " + near, gsearch("FSSP OR ICKSP Latin Mass parish near " + near)], ["Una Voce America", "https://unavoce.org/"], ["FSSP (Priestly Fraternity of St. Peter)", "https://fssp.org/"], ["SSPX", "https://sspx.org/"]]; $("lmOut").innerHTML = '<h2 style="margin-top:18px">' + (q ? "Search near " + esc(q) : "More directories") + '</h2><div class="list">' + X.map((x) => '<a class="item" target="_blank" rel="noopener" href="' + esc(x[1]) + '"><span><b>' + esc(x[0]) + '</b></span><span class="go">' + ic("external") + "</span></a>").join("") + "</div>"; };
  $("lmForm").onsubmit = (e) => { e.preventDefault(); draw($("lmQ").value.trim()); }; draw("");
}
function setMassTab(t, root){
  store("sa_massTab", t);
  root.querySelectorAll("#massTabs [data-t]").forEach((b) => { const on = b.dataset.t === t; b.setAttribute("aria-pressed", on); });
  $("massParish").hidden = t !== "parish"; $("massLatin").hidden = t !== "latin"; $("massEast").hidden = t !== "east";
}
