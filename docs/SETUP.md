# Setting up and maintaining the site (plain-English guide)

Nothing here needs coding. You only use github.com in your web browser. There are **three levels**: Level 1 is required, Levels 2 and 3 make things more reliable.

## Level 1: put the site online (required)
1. Unzip `st-anthonys-site.zip` on your computer.
2. Go to **github.com/SIRTACOOOOO/St.Anthonys**.
3. Click **Add file → Upload files**. Drag **everything inside the unzipped folder** (all files *and* folders, including the hidden `.github` and `.nojekyll` if your computer shows them) into the page. Folders can be dragged in too.
4. Scroll down, click **Commit changes**.
5. Check **Settings → Pages**: Source should be "Deploy from a branch", branch **main**, folder **/ (root)**. The site updates in about a minute at https://sirtacooooo.github.io/St.Anthonys/.
6. Open the site, go to **Settings** (inside the site) and press **Refresh app** once, so your browser forgets the old version.

> Tip: if the `.github` folder does not upload (some computers hide it), see Level 2, step 1.

## Level 2: automatic saved data (strongly recommended, free)
GitHub can run a small program for you every 6 hours. It saves articles, shop products, readings, the Traditional Mass texts, the Douay-Rheims Bible and the Baltimore Catechisms as files in your repo, so the site loads them instantly and they work even when other websites block visitors.

1. On github.com, in your repo, click **Add file → Create new file**. Type this as the name: `.github/workflows/update-data.yml`. Paste the contents of the same file from the zip. Click **Commit changes**. (Skip if the upload in Level 1 already included it.)
2. Click the **Actions** tab. If GitHub asks, click **"I understand my workflows, enable them"**.
3. Click **Refresh data** in the left list, then **Run workflow → Run workflow**.
4. Wait. The first run takes 10-20 minutes (it downloads the whole Bible). When the circle turns into a green check, you're done. New files appear in a `data` folder.
5. It then runs by itself every 6 hours. If a run shows a red ✗ one day, nothing breaks: the site keeps using the last saved copy.

To see what worked, open `data/manifest.json` in your repo.

## Level 3: your own "helper" for everyone (recommended, free, 10 minutes)
Some websites don't allow other websites to read them. The site uses free public helpers for that, which are sometimes busy. Your own helper is dependable, and **once you set it up here it works for every visitor automatically**. Nobody has to change a setting.
1. Make a free account at **cloudflare.com**.
2. Dashboard → **Workers & Pages → Create → Create Worker**. Name it (for example `st-anthonys-helper`), click **Deploy**, then **Edit code**.
3. Delete the sample code, paste in the contents of `cors-worker.js` from the zip, click **Deploy**. (When the site gains new sources, paste the newest version of that file again and Deploy.)
4. Copy the worker's address (it looks like `https://st-anthonys-helper.YOURNAME.workers.dev`).
5. On github.com open `config.json` in your repo, click the pencil (Edit), and change it to:
   `{ "helper": "https://st-anthonys-helper.YOURNAME.workers.dev/?url=%s" }` then **Commit changes**.
6. Open the site → Settings → **Connection check** to confirm. Sources that were blocked should now say "works through the site helper".
The helper only fetches the websites this project uses, and only for requests coming from your site.

## Things you do NOT need
- Nothing to install on your computer. Files in `tools/` are only for developers.
- No API keys, no accounts besides GitHub (and Cloudflare for Level 3).

## Day-to-day
- **Add your own article:** in your repo, open `articles`, add a `.md` file (copy `TEMPLATE.md`), and add its file name to `articles/index.json`.
- **Something won't load:** in the site open **Settings → Connection check**. It shows which outside websites are reachable and which are down.
- **Old version showing / icon not changing:** Settings → **Refresh app**.
- **Update the site:** upload the new files the same way as Level 1 (it replaces the old ones).

## Copyright notes
The Douay-Rheims Bible, the Baltimore Catechisms and the Traditional Mass texts are public domain or open source and are saved in your repo. The Catechism of the Catholic Church, FishEaters, New Advent and full blog articles are **not** copied: they are read live with a link to the original.

## Editor's choice (optional)

Open `config.json` on GitHub (pencil icon) and add your picks inside `"editors"`. Each list can hold plain names or, where it says so, small objects. Keep the commas and quotes exactly as they are in the file.

```json
"editors": {
  "prayers":    ["Hail Mary", "Memorare"],
  "bible":      ["John 3:16", "Psalm 23"],
  "catechism":  ["CCC 2558"],
  "saints":     ["St. Joseph"],
  "shopItems":  [{ "title": "Pocket rosary", "url": "https://example.com/rosary", "price": "$9", "img": "https://example.com/rosary.jpg" }],
  "shopStores": ["joppa"],
  "articles":   [{ "title": "A good article", "url": "https://example.com/article" }],
  "writers":    ["Fr. Z"],
  "podcasts":   ["Pints With Aquinas"],
  "episodes":   [{ "title": "Episode title", "show": "Pints With Aquinas", "url": "https://…/episode.mp3" }],
  "youtube":    ["Word on Fire"],
  "hub":        ["USCCB", "https://www.vatican.va"]
}
```

Visitors only see these if they turn on **Settings → Editor's choice** (off by default). Podcasts and Catholic Hub picks are moved to the top and tagged; the other kinds appear in a gold "Editor's choice" box at the top of their page. Writers must match a source name exactly as shown in the Articles filter.

## Newer options (Settings)

- **Top bar search**, **Home page** section toggles, and (when Editor’s choice is on) **show on the right side** and per-kind choices are all in Settings.
- Run **Actions → Refresh data** once so the Books list and the FishEaters saints snapshot are created.
- Paste the newest `cors-worker.js` into your Cloudflare Worker and press Deploy (adds keepthefaith.org, miracolieucaristici.org and PDF page-range support for the book reader).

## Your own icon on an article

At the top of an article file (next to `title:` and `date:`), add a line like:

```
icon: icons/ours.png
```

That picture is shown beside the article instead of the site’s default icon. Upload the picture to the `icons` folder (or use a full web address). Only use pictures you own or have permission to use.

## Editor copy (pick things, then export config.json)

Open `https://sirtacooooo.github.io/St.Anthonys/editor.html` (a copy of the site for the editor; it isn’t linked from the main site).

1. Browse as usual. On prayers, saints, articles (and the source list), shop items and shops, podcasts, Catholic Hub sites, Catechism pages and selected Bible verses, press **☆ Pick**. Prayers with Latin have a separate **Pick (Latin)**.
2. Open **★ Editor’s picks** (bottom left) to review or remove picks. Tick **Editor’s choice is on by default** if visitors should see it without turning it on.
3. Press **Download config.json** and upload it to the repository, replacing the old `config.json`. (It keeps your helper address.) Use **Import…** to load an existing config.json and keep editing.

The editor copy saves its own picks in your browser and never touches the public site’s settings.

`config.json` also has `"editorsDefault": true` or `false`: whether Editor’s choice is on for visitors who haven’t chosen themselves.

## Local parishes with Mass, Confession and Adoration times

Edit `parishes.json` in the main folder. The Find a Church page shows these above the finder and follows the Mass / Confession / Adoration buttons.

```json
{ "parishes": [
  { "name": "St. Mary", "address": "12 Main St, Town, MI", "phone": "555-0100", "url": "https://stmary.example",
    "form": "both",
    "mass": ["Sun 8:00, 10:30", "Mon–Fri 8:00"],
    "confession": ["Sat 3:30–4:30 PM", "Thu 7:30 AM"],
    "adoration": ["First Friday 9 AM–8 PM"],
    "notes": "Latin Mass on Sundays at 1 PM" }
] }
```

`form` can be `"of"` (New order), `"ef"` (Traditional Latin) or `"both"`; it only filters the Mass list.

## Devotions, notes and reminders

Rosary progress, novenas, examination ticks, notes and bookmarks are stored only in the visitor's browser (nothing is sent anywhere). Reminders work only while the site is open; the Settings page also offers calendar alarms (.ics) for the Angelus and the Rosary that always ring.

## Saints list — how it loads

The list is built into the site from the two General Calendars (names and feast dates), so it always appears, in calendar order (or starting from today; the choice is remembered). It never depends on another website to show.

1. `data/fe-saints.json` (made by the GitHub Action from FishEaters' sanctoral and customs pages) adds the saved FishEaters page links. They are matched to the built-in list by name and date ("St. Stephen, the First Martyr" finds "St. Stephen, Protomartyr").
2. If it is missing, the last live copy kept in the browser is used. Saints with no saved page open through New Advent.
3. "Refresh FishEaters links" forces a live load and shows the exact failure (network, HTTP, invalid page, parser) if it fails.
4. "Patron of …" lines come only from the site's own built-in list; Wikipedia is not used.

If "Technical details" shows the snapshot answered HTTP 404, open **Actions → Refresh data → Run workflow**. The log line `fe-saints …` and `data/manifest.json` (`feSaints.status`) say what FishEaters returned.

## Eucharistic Miracles — how it loads

1. `data/miracles.json` (made by the GitHub Action from miracolieucaristici.org's list page) holds, for each miracle: name, country/section, year when the list shows one, category and the **original link**. It is read first, so the list, search and country grouping work even when that website is down.
2. If it is missing, the copy last read live and kept in the browser is used, then the live website. "Refresh from the website" on the page forces a live read and shows the exact failure (network/CORS, timeout, parser).
3. Article text is **not** stored in the repository (it belongs to the exhibition's authors). Opening a miracle shows the saved details and a button to the original page; the article is read live when possible and kept only in the visitor's own browser. If it can't be read, the rest of the section is unaffected.
4. The museum tab always shows the "Visit the museum" link; the embedded view is optional. `data/miracle-posters.json` lists poster categories, captions and the **original picture addresses** (pictures are never copied); if it has no pictures the tab shows the gallery link and the exhibition's own page.
5. A failed update never replaces a working snapshot: the old files stay and `data/manifest.json` gets `miracles.lastError` / `posters.lastError` (HTTP error, timeout, network, invalid response or parser problem). A new list with fewer than 20 miracles, or fewer than 60% of the saved one, is rejected.

If the page says the snapshot answered HTTP 404, open **Actions → Refresh data → Run workflow** and read the `miracles` / `posters` lines in the log. Settings → Diagnostics → "Test Eucharistic Miracles" shows what every route returns.

## My Catholic Life saints and Books as text

- Saints → **My Catholic Life** lists the A–Z directory of mycatholic.life/saints. `data/ml-saints.json` (links only, made by the Action's `mlsaints` job) loads first; the live page is the fallback. Saints marked "Full reflection + audio" show the site's audio player (a Spreaker embed) above the reflection. "Read here" on any saint also falls back to this source when FishEaters has no page. **Redeploy `cors-worker.js`** (it now allows mycatholic.life).
- Books open as **readable text** by default (paragraphs rebuilt from the PDF's text, resizable, Paper/Sepia/Night). Pages with no text (scans) show as pictures automatically. "Page images" switches to the original look.

## Checking the Worker version

Open `https://YOUR-NAME.workers.dev/?version` in a browser. It must print the version written at the top of `cors-worker.js` (currently 2026-12-26-v5). Anything else, or "bad url", means an old copy is deployed: paste the whole file again and press Deploy. Settings → Diagnostics also prints "Worker version".

## FishEaters saints database

The Action's `fedb` job builds `data/fe-saints-db.json` (the `fe-saints` job runs first, so its links feed it). For each saint it joins:
- **sanctoral.html** — name, date, rank (e.g. "3 Cl."), vestment colour, Mass introit (needs at least 100 rows or the old file is kept);
- **customs.html and its feast pages** — links to FishEaters' own page for the saint, plus any short labelled facts on that page (Patronage / Symbols / Relics / Feast — never the page text);
- **lists.html** (apostles) and **14holyhelpers.html** — symbols, relics, patronage, feast.

The Saints page attaches each record to the matching saint in the built-in calendar (by name and date): chips for rank and colour, patronage and symbols on the card, and a "FishEaters saint record" box above the reading. Saints only FishEaters has get their own card. If it's missing the page still works; Settings → Diagnostics → Saints shows the file's status, and `data/manifest.json` → `feDb` has `status` per source or `lastError`.

## v40 changes

- **Melkite (Byzantine)**: the Eastern option is now Melkite. The Calendar has a Melkite card with Pascha by the Latin or the Julian date (your choice), the Great Fast, Palm Sunday, Ascension, Pentecost, All Saints, fasts, and the Great Feasts with their class. The feast list was written from memory of Melkite usage, so check it against your parish calendar.
- **Catechisms**: Compendium, Trent and Pius X now read inside the site. The "Update data" action saves them (job `catdocs`, files in `data/catechism/`). The Worker allow list gained `fordham.edu` and `ewtn.com`: re-paste `cors-worker.js` (version `2026-12-27-v6`) and Deploy.
- **Readings** are collapsible and show the full passage text (Douay-Rheims, with a King James backup).
- **Find a Church** embeds the USCCB Mass times map.
- **Miracles → Read here** shows posters. **My Catholic Life** is a tab inside Saints again.

## v41

The Byzantine calendar card now lists the fasts with dates for the year and the whole year month by month (Sundays of the Great Fast, Pascha-based feasts, Great Feasts, vigils), checked against the byzcath and Eparchy of Phoenix calendars.

## v42: Byzantine day-by-day feed

In the Byzantine Catholic view, the Calendar and Readings pages show the day's feast, readings and fasting from the church-year calendar of Byzantine Catholic Louisiana (`church-year.ics`). The "Update data" action saves it as `data/byz-calendar.json` (job `byzcal`); if that file is missing the site reads the feed directly. Links to the Cantor Institute (mci.archpitt.org) lectionary and calendar and to the SSJC calendar are shown with it. No Worker change is needed.

## v45

- **Subscribe** in the Byzantine Catholic view lists the Byzantine Catholic Louisiana church-year feed (Subscribe, Google, copy link).
- **Roman readings** now show their full text from the Bible on this site, even when the feed gives only the reference.
- **Blue theme** on feasts of Our Lady (and the Theotokos in the Byzantine view). Settings → Theme color: "Blue on Marian feast days", or pick "Blue (Marian)" to keep it.

## v49: Find a Church map

The USCCB page refuses to be shown inside other sites, so Find a Church draws its own map (Leaflet + OpenStreetMap). Gold pins are parishes with Mass times from MassTimes.org (the data behind the USCCB map); green pins are Catholic churches from OpenStreetMap. The "USCCB Mass times map" button still opens the real USCCB page in a new tab.


## v50 changes

- **Find a Church:** the MassTimes.org map is now the default (it loads inside the page). Pop-ups and redirects from it are blocked (iframe sandbox); a website cannot remove ads inside another site's page, so use a browser ad blocker for that. The map with church pins is a button above the map. Green pins now show any times saved in OpenStreetMap, plus links to look up times.
- Byzantine front page no longer shows readings; reading dropdowns start closed.
- Feast class now also shows the precedence number (1 to 13) from the Table of Liturgical Days.
- Shops: Little Rose Shop link fixed; Catholic Icing, TAN, Proud Catholic Company and Black Monk Rosaries are link-only (their catalogs would not load). Link-only stores are in the store menu and have a "Search products" button (Google search of that store).
- Traditional Mass: full Prayers at the foot of the altar (Psalm 42, Confiteor, Misereatur, Indulgentiam, versicles, Aufer a nobis, Oramus te).

## v51 changes

- Byzantine front page: readings are back as a short list of Bible references (tap one to read it); the Readings page has the full text.
- The FishEaters / own-search-engine card, Settings field and Home button were removed. "Search here" on Hub sites still works (Google site search).
- Shops: the scheduled update (Actions, "shops" job) now tries each store's Shopify catalog and then its WooCommerce store API, so more stores can list products. Run "Update data" once. Stores with no public catalog stay link-only with a "Search products" button.
- Find a Church: if the MassTimes.org parish data doesn't load for the pins map, the note says why.

## v53 changes

- Find a Church: the list under the search is now a full "Churches and times near you" list in the MassTimes style: name, distance, city, rite and language, phone, address, directions note, then Mass, Adoration, Confession and Devotions by day. It reads more field names, so it should cope with the real MassTimes data. It still depends on the MassTimes data service answering; if not, the note says why.

## v55 changes

- Find a Church: the MassTimes.org map is the only map; the "Churches and Mass times near you" list sits right below it (Mass, Adoration, Confession, Devotions by day). The OpenStreetMap pins map, the USCCB button and the Mass/Confession/Adoration chips were removed. The OpenStreetMap list only appears if the MassTimes list cannot load.

## v56 changes

- Find a Church: the MassTimes.org map is inside a dropdown that starts closed.
- New pages `start/` and `results/` (the Google-style start page, and the Google Programmable Search results page with its normal Google look, engine b7f35f5535c8d4291). Tiles on the start page open the matching page of the main site.

## v57 changes

- `results/` now looks like a normal search results page (logo, search pill, "All" tab, Google-style results, follows light or dark mode) while still using your Google Programmable Search engine.

## v58 changes

- Find a Church: the map (in the closed dropdown) is an OpenStreetMap map again, but every pin and the times in its popup come from MassTimes.org, the same data as the list below it. The embedded MassTimes.org page is gone.
- `results/` is your version of the results page, full width, with the search-box text now filled in from the address.

## v59 changes

- Find a Church: the distance is now a number you type (default 25 miles, 1 to 200). The list and the map pins only show churches within that distance.

## v60 changes

- Added `404.html`: a "page not found" page with the prayer to St. Anthony for finding lost things. GitHub Pages shows it automatically for missing pages. (The simple localhost server does not; open /404.html to see it.)

## v61 changes

- Blue icon for Marian feast days: the St. Anthony picture (`icons/anthony-blue.svg`) and the medal icon (tab icon, home-screen icon, header) turn blue on days the site uses the blue Marian theme.

## v62 changes

- Fish icons: full fish = abstinence from meat, half fish = partial abstinence (meat once a day at the main meal), "Fast" on fasting days. They show on the calendar grid, the day card, the Home "today" card and the fasting list. Pick one of four styles in Settings under "Fish icon" (default Solid).
- Traditional rules (1917 Code as kept in 1962): complete abstinence on all Fridays, Ash Wednesday, Good Friday, Ember Fridays and the vigils of the Assumption and Christmas; fast with partial abstinence on Lenten weekdays and Saturdays, Holy Saturday, Ember Wednesdays and Saturdays and the vigil of Pentecost. The vigil of All Saints is no longer listed (not in the 1962 calendar). Sources differ on Lenten Saturdays.
- Divine Office (Traditional): under Prayers > The Divine Office, "Pray it here" loads any of the eight hours for a chosen date from Divinum Officium (1960 rubrics) through your Cloudflare Worker, English or Latin. It needs the site running on GitHub Pages (the Worker only answers that address).

## v63
- Fish icons are now four detailed line-art styles (Scaled, Trout, Woodcut, Carp). Pick one in Settings > Fish icon. A full fish means abstinence; a half fish (head half solid, tail faded) means partial abstinence.

## v64
- Fish icon is now one icon: your reference fish, mirrored to face left (traced from the image, so it matches exactly). Full fish = abstinence; half fish (head half solid) = partial abstinence. The Fish icon picker in Settings was replaced by a small preview.

## v65
- Settings > Byzantine church: Ruthenian (default) or Melkite. Ruthenian = the full day-by-day feed. Melkite = the Melkite calendar computed in the app (Great Feasts, Triodion, fasts) with the shared Byzantine commemorations filled in, and a Pascha choice (Latin or Julian date). Readings come from the shared Byzantine lectionary and are only filled in for the Latin Pascha.

## v66: Cloudflare deploy
- Added `wrangler.jsonc` and `.assetsignore` so Cloudflare publishes the site as plain static files (no Hugo build). In the Cloudflare project, leave the Build command EMPTY; Deploy command stays `npx wrangler deploy`.
- `cors-worker.js` (v7) now accepts your GitHub Pages address and sancti-antonii.com / saint-anthonys-search.com (and www). Re-paste it into your helper Worker and Deploy, or Divine Office, Mass times and similar will only work on GitHub Pages.

## v67: Google Search Console
- Added `sitemap.xml` and `robots.txt` (main address sancti-antonii.com) and a canonical link on the home page. In Search Console add the property, then Sitemaps > enter `sitemap.xml`.

## v68: crawlable prayer pages
- `node tools/build.js` now also writes `/prayers/` and `/prayers/<id>/` (one plain page per prayer, English + Latin, with an "Open in the app" button to `/#prayers`) and rewrites `sitemap.xml`. The app itself still uses `#prayers`. The start page is no longer in the sitemap.

## v69
- **App copies for search:** /calendar/, /readings/, /bible/, /catechism/, /saints/, /shopping/, /articles/, /find-a-church/, /podcasts/, /hub/ look exactly like the app section (/#bible etc.). Choosing any other section there opens the real app at /#section. They are written by `node tools/build.js` and listed in sitemap.xml.
- **Contact:** footer link "Contact me" opens /reach-out/ (not in the sitemap, marked noindex). Its text comes from `contact.md` in the repo root; edit that file on GitHub (Markdown) to change the email or text.
- **Fasting:** solemnities (New order) and first-class feasts (Traditional) lift fast and abstinence, except Ash Wednesday, Holy Week, Good Friday and vigils. The day description says so and cites canons 1244–1253.

## v70
- **Catholic Hub:** every site is now a dropdown (closed). Inside: Pin, Open, Search here, Hide, and a list of pages from the site's own sitemap. The lists come from `data/hub-sitemaps.json`, written by the "Update data" action (new `sitemaps` job). Run the action once to fill them in; sites with no readable sitemap say so.
- **Subscribe to calendars:** each calendar is now a dropdown, closed by default.
- **Our Articles:** a plain date like 2026-12-30 is now read as that local day (it showed a day early).
- **Articles from other sites:** the preview line is shorter (about 80 characters).

## v71
- Favicon declared for Google: `favicon.ico`, `favicon-48.png`, `favicon-96.png` (plus the color-changing SVG for browsers). After deploying, open Search Console > URL Inspection for https://sancti-antonii.com/ and request indexing; Google can take days to weeks to show a favicon.

## v72
- **Short article links:** shared links to other sites' articles now use `#articles:z=...`, a compressed form made in the browser (`tools/src/linkpack.js`, no server or outside service). Old `a=` links still open. Do not reorder or remove entries in ZHOSTS/ZWORDS or change ZFREQ; only append.
- **Question pages:** /fasting-and-abstinence/, /feast-of-the-day/, /saint-of-the-day/ use the normal app layout with a written answer under it, and a box for today.
- **Structured data:** WebSite on the home page, BreadcrumbList on prayers and question pages.
- Jan 1 (Mary, Mother of God) is now labelled a solemnity, so Friday abstinence is lifted.

## v73
- Traditional rule corrected: a first-class feast in Lent (including a Lenten Friday) does NOT lift fast or abstinence. It still lifts them outside Lent. The New Order solemnity rule is unchanged.
- Melkite mode links to melkitetypikon.org for the month (its month pages include weekday readings).

## v74
- Removed the YouTube tab (page, channel list and its editor category).

## v75
- Readings page: new "Liturgy of the Hours" card. Ordinary Form lists the five hours with links to Universalis for the day (the text is copyrighted, so links only); Extraordinary Form points to the Divine Office reader under Prayers.
- Saints page: link to the Tiny Saints generator.
- Shopping: added Tiny Saints, Shining Light Dolls, Brick House in the City, Into the Deep, Gather & Pray, Annunciation Designs, The Daily Grace Co., Bernadette Paoni, West Coast Catholic, Stella & Tide and Luxangelae (Ko-fi). Black Monk Rosaries corrected to a plain link (it is a Wix site, not Shopify).
- Catholic Hub: added Catholic All Year, Liturgy of Ours, Tiny Saints generator and the shops above. Sitemap lists fill in after the next "Update data" run.
- Catechism question pages are generated by tools/build-catechism.js from the Baltimore text after "Update data".
