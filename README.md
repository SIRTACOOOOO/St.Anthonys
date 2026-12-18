# St. Anthony’s Catholic Search

A free Catholic start page (works as an installable app). Search the web **or** this site: Bible, catechisms, prayers, saints, daily readings, a liturgical calendar, articles and Catholic shops.

Live site: https://sirtacooooo.github.io/St.Anthonys/

## Put it on GitHub Pages (3 steps)
1. Upload **everything in this folder** to your `St.Anthonys` repository (drag the files and folders onto GitHub, *Add file → Upload files*). Replace the old `index.html`, `manifest.webmanifest`, `sw.js` and `icon.svg`.
2. *Settings → Pages* → deploy from the `main` branch, root folder.
3. Open the site. On a phone choose *Add to Home Screen*; on a computer use the install icon in the address bar.

> Only `index.html` is needed for the site to run, but the icons, `calendar/` (subscribable feeds) and `articles/` are separate files — upload them too.

## Add an article
1. Copy `articles/TEMPLATE.md`, rename it (e.g. `my-first-article.md`), edit the top lines (title, author, date, summary) and write below them.
2. Add the file name to `articles/index.json`: `{ "articles": ["my-first-article.md"] }`.

Articles by you and by friends appear in **Our Articles** and together with the blog articles in **Articles**. The template file itself is never shown on the site.

## Calendar
* **Ordinary Form** (US) and **Traditional 1962** (rubrics of 1960), with the liturgical color of every day.
* Subscribe from the Calendar page — Google Calendar, Apple, Outlook. There are feeds for every day, and for each color separately (white, red, green, violet, rose, black). Joe Antognini’s 1962 feed is offered too.
* The feeds live in `calendar/` and cover 2025–2040. Rebuild them with `node tools/build-calendar.js`.
* Settings: default form (New / Traditional), hide the options for one form everywhere, and a seasonal theme that changes the site’s colors with the liturgical season.

## Optional: faster articles and shops
Browsers can’t always read other websites directly. The included GitHub Action (`.github/workflows/update-data.yml`) runs every 6 hours, saves headlines and shop products into `data/`, and the site uses them first. It stores only titles, links and short excerpts. Enable it under *Actions* (and allow “Read and write permissions” for workflows in *Settings → Actions → General*).

## Sources and rights
* Prayers and saints: **FishEaters** (main) and **New Advent**; Bible: Douay-Rheims and others; Catechism: CCC (via Vatican / SC Borromeo), Baltimore Catechisms (Project Gutenberg, public domain).
* The reader view shows third-party pages **in the visitor’s browser** with a link to the original. If you ever worry about a source, hide it in the Catholic Hub, or contact the publisher.
* Icons: GNOME **Adwaita** symbolic icons, licensed CC-BY-SA 3.0 / LGPL 3.0. The app icon is a recolored Benedict medal.
* Calendar data: General Roman Calendar (Ordinary Form, USA) and the 1960 General Roman Calendar. Check anything critical against your missal or ordo.

## Rebuilding the site file
Source lives in `tools/src` and `js/liturgy.js`. `node tools/build.js` writes `index.html`.
