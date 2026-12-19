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
  const times = t.service_times || t["service_times:mass"] || "";
  const safeSite = /^https?:\/\//i.test(site) ? site : (site ? "https://" + site.replace(/^\/+/, "") : "");
  return '<div class="card"><h3>' + esc(t.name || "Catholic church") + '</h3><div class="meta">' + (la != null ? dist(lat, lon, la, lo).toFixed(1) + " mi" : "") + (addr ? " · " + esc(addr) : "") + "</div>" +
    (times ? '<p><b>Mass times (as tagged on OpenStreetMap):</b> ' + esc(times) + '</p>' : '<p class="meta">No Mass times are listed for this church on OpenStreetMap. Check its website or bulletin.</p>') +
    '<div class="row" style="flex-wrap:wrap">' + (safeSite ? '<a class="primary" target="_blank" rel="noopener" href="' + esc(safeSite) + '">' + ic("external") + " Website &amp; Mass times</a>" : '<a class="ghost" target="_blank" rel="noopener" href="' + esc(gsearch((t.name || "Catholic church") + " " + (addr || "") + " Mass times")) + '">' + ic("search") + " Find website</a>") +
    (phone ? '<a class="ghost" href="tel:' + esc(phone.replace(/[^\d+]/g, "")) + '">' + esc(phone) + "</a>" : "") +
    (la != null ? '<a class="ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + la + "," + lo + '">Directions ' + ic("external") + "</a>" : "") + "</div></div>";
}
async function runFinder(root){
  const q = $("mfQ").value.trim(); const out = $("mfOut"); if(!q){ out.innerHTML = '<div class="note">Enter a ZIP code, city or address.</div>'; return; }
  const miles = +$("mfR").value; out.innerHTML = '<div class="empty">Searching…</div>';
  try{
    const g = await geocode(q); const els = (await overpass(g.lat, g.lon, Math.round(miles * MILE))).filter((e) => e.tags && e.tags.name);
    els.sort((a, b) => { const A = a.lat != null ? a : a.center, Bc = b.lat != null ? b : b.center; return dist(g.lat, g.lon, A.lat, A.lon) - dist(g.lat, g.lon, Bc.lat, Bc.lon); });
    const withTimes = els.filter((e) => e.tags.service_times || e.tags["service_times:mass"]).length;
    out.innerHTML = '<p class="meta">' + els.length + " Catholic churches within " + miles + " mi of " + esc(g.name.split(",").slice(0, 3).join(",")) + (withTimes ? " · " + withTimes + " with Mass times listed" : "") + '. Always confirm times on the parish website.</p>' +
      (els.length ? els.slice(0, 40).map((e) => churchCard(e, g.lat, g.lon)).join("") : '<div class="empty">Nothing found in that radius. Try a larger radius, or use the directories below.</div>') + dirCards(q);
  }catch(e){
    out.innerHTML = '<div class="err">' + (e.message === "nf" ? "Couldn’t find that place. Try a ZIP code or “City, State”." : "The free map servers are busy right now (they limit how often they can be asked). Wait a minute and try again — results you’ve already loaded are remembered on this device. The links below work in the meantime.") + "</div>" + dirCards(q);
  }
}
function dirCards(q){
  const near = q || "me";
  const L = [["Google Maps: Catholic Mass near " + near, gmaps("Catholic church Mass times near " + near)], ["MassTimes.org", "https://www.masstimes.org/"], ["Discover Mass", "https://www.discovermass.com/"], ["Search the web: Mass times near " + near, gsearch("Catholic Mass times near " + near)]];
  return '<h2 style="margin-top:22px">More ways to find Mass</h2><div class="list">' + L.map((x) => '<a class="item" target="_blank" rel="noopener" href="' + esc(x[1]) + '"><span><b>' + esc(x[0]) + '</b></span><span class="go">' + ic("external") + "</span></a>").join("") + "</div>";
}
const USCCB = (lat, lon) => "https://www.usccb.org/mass-times" + (lat != null ? "?lat=" + (+lat).toFixed(7) + "&lon=" + (+lon).toFixed(7) : "");
const LMAP = "https://viewer.mapme.com/tradvillage";
const frameHTML = (url, title, note) => '<iframe src="' + esc(url) + '" title="' + esc(title) + '" loading="lazy" referrerpolicy="no-referrer" style="width:100%;height:560px;border:1px solid var(--line);border-radius:12px;margin-top:12px"></iframe><p class="meta">' + note + "</p>";
inits.mass = (force, id, arg) => {
  const root = $("p-mass"); const want = (arg === "latin" || id === "latinmass") ? "latin" : (arg === "parish" ? "parish" : (load("sa_massTab") || "parish"));
  if(root.dataset.f !== "1"){ root.dataset.f = "1"; mountMass(root); }
  setMassTab(want, root);
};
function mountMass(root){
  root.innerHTML = '<h1>Find Mass</h1><p class="lead">Find a Mass near you, with times and links to parish websites.</p>' +
    '<div class="chips" role="tablist" id="massTabs"><button class="chip" role="tab" data-t="parish">Parish Mass</button><button class="chip" role="tab" data-t="latin">Traditional Latin Mass</button></div>' +
    '<div id="massParish"></div><div id="massLatin"></div>';
  root.querySelectorAll("#massTabs [data-t]").forEach((b) => b.onclick = () => { history.replaceState(null, "", "#mass:" + b.dataset.t); setMassTab(b.dataset.t, root); });
  const P = $("massParish");
  P.innerHTML = '<form class="card row" id="mfForm" style="flex-wrap:wrap"><input class="f" id="mfQ" placeholder="ZIP code, city or address" style="flex:1;min-width:200px" aria-label="Location"><button class="primary" type="submit">' + ic("search") + ' Find Mass</button><button class="ghost" type="button" id="mfGeo">Use my location</button></form>' +
    '<div class="row" style="flex-wrap:wrap;margin-top:12px"><a class="primary" id="mfOpen" target="_blank" rel="noopener" href="' + USCCB() + '">' + ic("external") + ' Open the USCCB Mass times map</a><button class="ghost" id="mfShow">Show the map here</button><button class="ghost" id="mfList">List nearby churches</button></div>' +
    '<div id="mfFrame"></div><div class="note" style="margin-top:10px">Map and Mass times come from the U.S. Conference of Catholic Bishops. If the map stays blank here, the site doesn’t allow embedding — use “Open the USCCB Mass times map”. “List nearby churches” uses OpenStreetMap and shows Mass times only where volunteers added them.</div><div id="mfOut" style="margin-top:14px"></div>';
  let at = null;
  const place = async (lat, lon) => { at = [lat, lon]; $("mfOpen").href = USCCB(lat, lon); $("mfFrame").innerHTML = frameHTML(USCCB(lat, lon), "USCCB Mass times", "If the map stays blank, use “Open the USCCB Mass times map”."); };
  $("mfForm").onsubmit = async (e) => { e.preventDefault(); const q = $("mfQ").value.trim(); if(!q) return; $("mfFrame").innerHTML = '<div class="empty">Finding that place…</div>'; try{ const g = await geocode(q); await place(g.lat, g.lon); }catch(er){ $("mfFrame").innerHTML = '<div class="err">' + (er.message === "nf" ? "Couldn’t find that place. Try a ZIP code or “City, State”." : "The place-lookup service is busy. Try again in a minute, or open the USCCB map and search there.") + "</div>"; } };
  $("mfGeo").onclick = () => { if(!navigator.geolocation){ toast("Location isn’t available here"); return; } navigator.geolocation.getCurrentPosition((p) => { $("mfQ").value = p.coords.latitude.toFixed(4) + ", " + p.coords.longitude.toFixed(4); place(p.coords.latitude, p.coords.longitude); }, () => toast("Couldn’t get your location"), { timeout:10000 }); };
  $("mfShow").onclick = () => { $("mfFrame").innerHTML = frameHTML(at ? USCCB(at[0], at[1]) : USCCB(), "USCCB Mass times", "If the map stays blank, use “Open the USCCB Mass times map”."); };
  $("mfList").onclick = () => runFinder(root);
  $("mfOut").innerHTML = dirCards("");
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
  $("massParish").hidden = t !== "parish"; $("massLatin").hidden = t !== "latin";
}
