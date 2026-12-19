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
inits.mass = () => {
  const root = $("p-mass"); if(root.dataset.f) return; root.dataset.f = "1";
  root.innerHTML = '<h1>Mass Finder</h1><p class="lead">Find Catholic churches near you with their websites and Mass times.</p>' +
    '<form class="card row" id="mfForm" style="flex-wrap:wrap"><input class="f" id="mfQ" placeholder="ZIP code, city or address" style="flex:1;min-width:200px" aria-label="Location"><select class="f" id="mfR" style="max-width:130px" aria-label="Radius"><option>5</option><option selected>10</option><option>25</option></select><span class="meta">miles</span><button class="primary" type="submit">' + ic("search") + " Find Mass</button><button class=\"ghost\" type=\"button\" id=\"mfGeo\">Use my location</button></form>" +
    '<div class="note" style="margin-top:10px">Church data comes from OpenStreetMap, so it can be incomplete and Mass times are only shown where volunteers have added them. Each result links to the parish website for the official schedule. Looking for the Traditional Latin Mass? Use the <a href="#latinmass">Latin Mass Finder</a>.</div><div id="mfOut" style="margin-top:14px"></div>';
  $("mfForm").onsubmit = (e) => { e.preventDefault(); runFinder(root); };
  $("mfGeo").onclick = () => { if(!navigator.geolocation){ toast("Location isn’t available here"); return; } navigator.geolocation.getCurrentPosition((p) => { $("mfQ").value = p.coords.latitude.toFixed(4) + ", " + p.coords.longitude.toFixed(4); runFinder(root); }, () => toast("Couldn’t get your location"), { timeout:10000 }); };
  $("mfOut").innerHTML = dirCards("");
};
inits.latinmass = () => {
  const root = $("p-latinmass"); if(root.dataset.f) return; root.dataset.f = "1";
  const MAP = "https://viewer.mapme.com/tradvillage";
  root.innerHTML = '<h1>Latin Mass Finder</h1><p class="lead">Find a Traditional Latin Mass (1962 Missal) near you.</p>' +
    '<div class="card"><h3>Latin Mass map — latinmass.com</h3><p class="meta">The most complete map of Traditional Latin Masses, kept by Latin Mass Magazine. Click a pin for the parish, Mass times and a link to its website.</p><div class="row" style="flex-wrap:wrap"><a class="primary" target="_blank" rel="noopener" href="' + MAP + '">' + ic("external") + ' Open the map</a><button class="ghost" id="lmShow">Show the map here</button><a class="ghost" target="_blank" rel="noopener" href="https://www.latinmass.com/find-latin-mass">latinmass.com page ' + ic("external") + '</a><a class="ghost" target="_blank" rel="noopener" href="https://www.latinmass.com/map-update">Submit a correction</a></div><div id="lmFrame"></div></div>' +
    '<form class="card row" id="lmForm" style="flex-wrap:wrap;margin-top:14px"><input class="f" id="lmQ" placeholder="ZIP code or city" style="flex:1;min-width:200px" aria-label="Location"><button class="primary" type="submit">' + ic("search") + ' Search nearby</button></form><div id="lmOut"></div>' +
    '<div class="note" style="margin-top:12px">latinmass.com doesn’t offer a data feed, so Mass times can’t be copied onto this page. Use the map for times and parish links; the search buttons open Google Maps and the web for your area. For regular parishes see the <a href="#mass">Mass Finder</a>.</div>';
  $("lmShow").onclick = () => { $("lmFrame").innerHTML = '<iframe src="' + MAP + '" title="Latin Mass map" loading="lazy" style="width:100%;height:520px;border:1px solid var(--line);border-radius:12px;margin-top:12px"></iframe><p class="meta">If the map stays blank, the site doesn’t allow embedding — use “Open the map”.</p>'; };
  const draw = (q) => { const near = q || "me"; const L = [["Google Maps: Latin Mass near " + near, gmaps("Traditional Latin Mass near " + near)], ["Web: Traditional Latin Mass times near " + near, gsearch("Traditional Latin Mass times near " + near)], ["Web: FSSP / ICKSP parishes near " + near, gsearch("FSSP OR ICKSP Latin Mass parish near " + near)], ["Una Voce America", "https://unavoce.org/"], ["FSSP (Priestly Fraternity of St. Peter)", "https://fssp.org/"], ["SSPX", "https://sspx.org/"]]; $("lmOut").innerHTML = '<h2 style="margin-top:18px">' + (q ? "Search near " + esc(q) : "More directories") + '</h2><div class="list">' + L.map((x) => '<a class="item" target="_blank" rel="noopener" href="' + esc(x[1]) + '"><span><b>' + esc(x[0]) + '</b></span><span class="go">' + ic("external") + "</span></a>").join("") + "</div>"; };
  $("lmForm").onsubmit = (e) => { e.preventDefault(); draw($("lmQ").value.trim()); }; draw("");
};
