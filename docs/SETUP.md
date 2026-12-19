> Setup and maintenance notes for the site owner. The public description is in the main README.

<div align="center">

<img src="icon-192.png" width="96" alt="St. Anthony’s Catholic Search icon">

# St. Anthony’s Catholic Search

**A Catholic start page and library — search the web, or search everything on the site.**

Bible · Catechisms · Prayers · Saints · Daily Readings · Liturgical Calendar · Articles · Shops · Catholic Hub

[Live site](https://sirtacooooo.github.io/St.Anthonys/) · [Install as an app](#install-as-an-app) · [Add an article](#add-an-article) · [Subscribe to the calendar](#the-calendar)

</div>

---

## Reliable loading (read this if something won't load)

Browsers stop a website from reading most other websites (CORS). So the site works in layers, and one failing source never breaks a section:

1. **Saved data in `data/`** (same origin, instant, works offline). Written by the **Refresh data** GitHub Action every 6 hours: article headlines/excerpts (`feeds.json`), shop products (`shops.json`), the next 3 weeks of readings (`readings.json`), the **Douay-Rheims** (`bible/drb/*.json`) and **Baltimore Catechisms 1-3** (`catechism/*.txt`) — all public domain. `data/manifest.json` shows what worked on the last run.
2. **Live sources**, read directly when the source allows it.
3. **Helper services** (public CORS helpers, or **your own**, see below) when a source blocks direct reading. Helpers that keep failing are skipped for a few minutes, and requests are limited so nobody is hammered.
4. **A clear message** saying what failed and why, a *Try again* button, and a link to the original.

**First-time setup:** after uploading the files, open GitHub → *Actions* → *Refresh data* → *Run workflow*. The first run takes 10-20 minutes (it downloads the whole Douay-Rheims); later runs take about a minute. If a source is down that day, the run keeps the older copy and tries again at the next schedule. In *Settings → Pages* nothing else is needed.

**Check what's reachable:** Settings → *Connection check* tests every outside source from your device.

**Optional, most reliable helper:** deploy `tools/cors-worker.js` as a free Cloudflare Worker, then paste `https://YOUR-NAME.workers.dev/?url=%s` into Settings → *Your own helper*. It only fetches the sites this project uses.

**Offline:** `sw.js` pre-caches the app and `data/`, and remembers Bible/catechism pages you have opened. If the app looks stale after an update, Settings → *Refresh app*.

**Not copied into the repo (copyright):** the Catechism of the Catholic Church, FishEaters, New Advent articles, and the full text of blog articles. They are read live, one page at a time, with a link to the original. Bibles other than the Douay-Rheims are read live from bible.helloao.org.

## New in this version

- **Mass Finder** (`#mass`): enter a ZIP, city or address and see nearby Catholic churches with website, phone, directions and any Mass times tagged on OpenStreetMap (Nominatim + Overpass). Results are cached on the device for 12 hours and requests are spaced out, so the free public servers are not hammered. Times are only shown where volunteers added them; always confirm on the parish website.
- **Latin Mass Finder** (`#latinmass`): embeds/links the latinmass.com map (MapMe viewer, which has no data feed) plus Google Maps/web searches for your area, Una Voce, FSSP and SSPX.
- **Theme color** (Settings): follow today's liturgical color (default), or pick green, violet, rose, red, white, black, or the original deep green.
- **Refresh app** (Settings): clears the service worker and cached copy. If the icon or an old version seems stuck after you upload new files, press it (and upload `sw.js` too).
- Bibles list is limited to Catholic translations (Douay-Rheims plus Catholic editions available from the helloao library). Douay-Rheims markup like `<sc>` is stripped.
- Calendar feeds no longer use emoji; each event description links to the site, FishEaters, New Advent and the day's readings/Mass texts. The Calendar page shows the same links.

## What it is
A free, static website (plain HTML, CSS and JavaScript — no server, no accounts, no tracking). It works as a normal website and as an installable app (PWA). Everything you choose is saved only in your own browser.

## Features

| Page | What you can do |
|---|---|
| **Home** | Search the web with your chosen engine, or press **Search this site** to search Scripture, catechisms, prayers, saints, feasts, quotes, articles and shops at once. Below the search: today’s feast and color, Mass readings, saint of the day, quote of the day and the latest articles. |
| **Calendar** | A month view with the **liturgical color** of every day, for the **Ordinary Form (US)** and the **Traditional 1962** calendar. Subscribe in Google, Apple or Outlook — for all days or for one color. |
| **Daily Readings** | New: the day’s readings. Traditional: the Epistle and Gospel of the 1962 Mass (Divinum Officium). |
| **Prayers** | A built-in library that works offline (English and Latin), **FishEaters** prayers read in the site, and links to other sources. Share any prayer. |
| **Bible** | Douay-Rheims plus other English translations. Share any verse. |
| **Catechism** | Catechism of the Catholic Church, Baltimore Catechisms 1–3 (searchable), and more. Share any paragraph or answer. |
| **Saints** | A saint directory, **FishEaters** and **New Advent** as sources. Every saint card shows the feast day in the new calendar and the 1962 calendar. Read saints in the site. |
| **Shopping** | Catholic shops in one place with product pictures, names and prices where the shop allows it, and a link for every shop. |
| **Articles / Our Articles** | Catholic blogs and magazines, plus articles by you and your friends — all readable in the site. |
| **Catholic Hub** | Every Catholic website we draw from. Search inside a site, add your own, or **hide** a source everywhere. |
| **Settings** | Search engine, light/dark, **app icon** (Benedict medal or St. Anthony cross), seasonal theme, default form (New or Traditional), hide the options for one form everywhere, hidden sources. |

### Seasonal theme
The header, icon and (in dark mode) the whole page take the **liturgical color of the day**: violet in Advent and Lent, rose on Gaudete and Laetare, white at Christmas and Easter, red for martyrs and Pentecost, green in Ordinary Time, black on Good Friday and All Souls (Traditional). Accents are always antique gold on parchment, in a classic serif. Turn this off in Settings.

### Icons
Two icon designs, each in six liturgical colors, are in `icons/`:

* `medal-<color>-512.png` — the Benedict medal (recolored from your artwork)
* `anthony-<color>.svg` — the St. Anthony cross from the original `icon.svg`

The site picks the right one for the day (header and browser tab) — choose the design in **Settings → App icon**. The home-screen icon of the installed app is fixed by the browser; it uses the green medal (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`). To use another, copy a file from `icons/` over those names.

## Put it on GitHub Pages
1. Open your repository `SIRTACOOOOO/St.Anthonys` and choose **Add file → Upload files**.
2. Drag in **everything from this folder** (keep the folders) and commit. Replace the old `index.html`, `manifest.webmanifest`, `sw.js` and `icon.svg`.
3. **Settings → Pages**: deploy from the `main` branch, folder `/ (root)`.
4. Visit https://sirtacooooo.github.io/St.Anthonys/ (it can take a minute).

> `index.html` alone runs the site, including the icons that change color. The other files add: the installable-app icons, the calendar feeds (`calendar/`), your articles (`articles/`) and the optional automatic refresh (`.github/`, `data/`).

## Install as an app
* **iPhone / iPad:** Safari → Share → *Add to Home Screen*.
* **Android:** Chrome → menu → *Install app*.
* **Computer:** the install icon in the address bar of Chrome or Edge.

## Add an article
1. Copy `articles/TEMPLATE.md` and rename it, e.g. `advent-reflection.md`.
2. Edit the top lines (title, author, date, summary, tags) and write your article below them in simple Markdown (`##` headings, `**bold**`, `*italic*`, lists, `>` quotes, `[links](https://…)`).
3. Add the file name to `articles/index.json`:
   ```json
   { "articles": ["advent-reflection.md"] }
   ```
Anyone’s articles — yours or a friend’s — appear in **Our Articles** and mixed into **Articles**. `TEMPLATE.md` itself is never shown.

## The calendar
* **Ordinary Form (US):** General Roman Calendar with US adaptations (Epiphany and Ascension on their US days, Corpus Christi on Sunday, etc.).
* **Traditional (1962):** the General Roman Calendar of 1960 with its classes, Ember days, Septuagesima, Rogation days, vigils and commemorations.
* Feeds live in `calendar/` (`of-all.ics`, `ef-violet.ics` …) for 2025–2040. Regenerate them with `node tools/build-calendar.js`.
* Subscribe from the Calendar page. Joe Antognini’s Tridentine calendar is offered as an extra option.
* Liturgical details should be double-checked against your missal or ordo for anything important.

## Optional: automatic refresh
Browsers can’t always read other sites directly, so a GitHub Action (`.github/workflows/update-data.yml`) can refresh headlines and shop products every six hours into `data/`, and the site uses that first. It stores only titles, links, short excerpts and product listings — never full third-party articles. To use it: **Settings → Actions → General → Workflow permissions → Read and write**, then run the workflow once from the **Actions** tab.

## Files
```
index.html              the whole site (inlined styles, icons, scripts)
manifest.webmanifest    app name, colors and icons
sw.js                   offline support
icon-*.png, icon.svg    app icons (default: green Benedict medal)
icons/                  icons in all liturgical colors + the Adwaita icon sprite
calendar/               subscribable .ics feeds
articles/               your articles (TEMPLATE.md, index.json)
data/                   optional snapshots written by the GitHub Action
js/liturgy.js           the liturgical calendar engine (both forms)
tools/                  build scripts and the readable source of index.html
```
To change the site, edit files in `tools/src` and `js/liturgy.js`, then run `node tools/build.js` to rebuild `index.html`. (`python3 tools/make-icons.py <medal.png>` rebuilds the icons.)

## Troubleshooting
* **A page says it can’t load something** — the source website may block other sites from reading it. Use the “open the original” link; try again later; or enable the optional automatic refresh.
* **Calendar links don’t work** — they only work once the site is on GitHub Pages (a public address).
* **Colors didn’t change** — the theme follows today’s date and the form you picked (New or Traditional). Check **Settings → Liturgical-season theme**.
* **I want a source gone** — use the eye icon in the **Catholic Hub**.

## Sources, credits and rights
* **Prayers and saints:** FishEaters (main), New Advent. **Bible:** Douay-Rheims and other translations. **Catechisms:** CCC (Vatican / SC Borromeo), Baltimore Catechisms (Project Gutenberg, public domain). **Readings:** the catholic-readings-api feed and Divinum Officium. **Calendar:** General Roman Calendar and the 1960 calendar; Joe Antognini’s feed is linked.
* **Reader view:** other sites’ pages are fetched and shown **in the visitor’s browser** for reading, with the source named and a link to the original. All rights stay with their authors and publishers. If a publisher objects, hide the source in the Catholic Hub or remove it from `tools/src/data.js`.
* **Icons:** GNOME **Adwaita** symbolic icons (CC-BY-SA 3.0 / LGPL 3.0); the Benedict medal artwork is yours, recolored; the St. Anthony cross comes from the original `icon.svg`.
* **Licence:** GPL-3.0 (see `LICENSE`).

*Ad majorem Dei gloriam.*
