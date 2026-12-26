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
3. Delete the sample code, paste in the contents of `tools/cors-worker.js` from the zip, click **Deploy**. (When the site gains new sources, paste the newest version of that file again and Deploy.)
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
- Paste the newest `tools/cors-worker.js` into your Cloudflare Worker and press Deploy (adds keepthefaith.org, miracolieucaristici.org and PDF page-range support for the book reader).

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

## Saints list (FishEaters) — how it loads

1. `data/fe-saints.json` (made by the GitHub Action from FishEaters' sanctoral and customs pages) is read first. No third-party site is needed.
2. If it is missing, the last live copy saved in the browser is used, then the built-in calendar of saints; the page also tries FishEaters in the background.
3. "Refresh from FishEaters" on the page forces a live load and shows the exact failure (network, HTTP, invalid page, parser) if it fails.

If the page says the snapshot answered HTTP 404, open **Actions → Refresh data → Run workflow**. The log line `fe-saints …` and `data/manifest.json` (`feSaints.status`) say precisely what FishEaters returned.
