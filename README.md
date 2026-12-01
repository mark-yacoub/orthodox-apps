# OrthodoxApps (orthodoxapps.com)

A curated showcase of apps, websites, and developer APIs made by and for the Orthodox Christian world — Coptic, Greek / Byzantine, Slavic / Russian, Ethiopian & Eritrean, Syriac, and Armenian.

It is **not** a store that hosts apps. Each listing links straight to the App Store, Google Play, the website, or the GitHub repo.

---

## Features

- **Tradition filter**: `All`, the umbrella filters `Oriental Orthodox` and `Eastern Orthodox`, and individual traditions (`Coptic`, `Greek / Byzantine`, `Slavic / Russian`, `Ethiopian & Eritrean`, `Syriac`, `Armenian`).
  - Pan-Orthodox and pan-Christian apps (e.g. *Catena Bible*) show under every tradition.
  - Picking an umbrella shows every tradition under it (e.g. `Oriental Orthodox` includes Coptic, Armenian, Syriac, and Ethiopian).
  - Cards carry no tradition tags. The filter already shows the tradition, so the UI stays clean.
- **Categories**, in display order. Each app has one primary category and, at most, a clear secondary one:
  1. Liturgy & Daily Prayers
  2. Holy Scripture
  3. Patristics & Church History
  4. Sermons & Podcasts
  5. Apologetics
  6. Hymns, Chants & Psalmody
  7. Icons & Sacred Art
  8. Parish, Calendar & Fasting
  9. Language & Dictionaries
  10. Games & Quizzes
  11. Developer APIs (Developer Corner, with cURL / JS / Python snippets)
- **Responsive navigation**: a unified sticky tradition filter and scrollable category chip bar across desktop and mobile.
- **Ordering**: mobile apps are sorted by popularity. Websites are sorted oldest first and get a `Since YYYY` badge.
- **Consistent badges**: `★ rating (N+ downloads)` or `★ rating (N ratings)`. Version numbers are left out on purpose, so there is nothing to keep up to date.
- **Screenshot lightbox**: click a screenshot to open a full-screen carousel. Use the ←/→ keys on desktop or swipe on a phone.

---

## Add Your App

Every app lives in the file for the tradition its makers come from:

| File | Tradition |
| :--- | :--- |
| [`apps/coptic.toml`](apps/coptic.toml) | Coptic |
| [`apps/ethiopian.toml`](apps/ethiopian.toml) | Ethiopian & Eritrean |
| [`apps/syriac.toml`](apps/syriac.toml) | Syriac |
| [`apps/armenian.toml`](apps/armenian.toml) | Armenian |
| [`apps/greek.toml`](apps/greek.toml) | Greek / Byzantine (incl. Antiochian) |
| [`apps/slavic.toml`](apps/slavic.toml) | Slavic / Russian (incl. Serbian, OCA, ...) |

1. Copy the block from [`apps/_TEMPLATE.toml`](apps/_TEMPLATE.toml) to the **end** of your tradition's file.
2. Fill in the title, description, categories, links, and `audience`, which says who the app is for: only your tradition, all Oriental or all Eastern Orthodox, all Orthodox, or all Christians.
3. Optionally run `python3 scripts/build_catalog.py --check`.
4. Open a pull request that changes only your tradition's file. A GitHub Action checks the entry, its links, and (for store apps) that the App Store / Google Play listing can be read. A dead link in someone else's entry shows as a warning and won't block your PR.

Don't commit `data/resources.json` or `data/meta.json`. They are build outputs, ignored by git, and rebuilt on every deploy.

You don't enter ratings, download counts, icons, or screenshots for store apps. They are pulled from the App Store and Google Play when the site is built. Websites can supply images, as the template explains.

### Adding a new tradition

Create `apps/<name>.toml`, e.g. `apps/indian.toml`, starting with:

```toml
[tradition]
name       = "Indian / Malankara"
short_name = "Indian"   # optional; compact label for the sticky switcher (defaults to name)
family     = "oriental" # oriental | eastern
color      = "#FACC15"
```

The new filter chip appears automatically.

### Adding a new category (maintainers)

Categories live in [`apps/_categories.toml`](apps/_categories.toml), which the build and the website both read. Add a `[[category]]` block there, then list the id in `apps/_TEMPLATE.toml` and the name in this README. The build fails until all three agree.

---

## How It Works

```
apps/*.toml  ──►  scripts/build_catalog.py  ──►  data/resources.json   (apps; not committed)
                     │  validates entries         data/meta.json        (traditions + categories; not committed)
                     │  fetches store data  ◄──►  data/store_cache.json (last good store data; committed)
                     │  picks up assets/icons/<id>.png, assets/screenshots/<id>/*
                     │  stamps ?v=<hash> cache-busting queries in index.html & js/*.js
index.html + js/*.js (ES modules) + css/style.css load data/*.json (a static site)
```

**Filtering:** an app shows under its own tradition. If its audience is `oriental` or `eastern`, it also shows under every tradition in that family. If its audience is `orthodox` or `christian`, it shows everywhere.

**Badges:** `★ rating (downloads)`. The rating is a weighted average of both stores, and downloads come from Google Play. iOS-only apps show the number of ratings instead. Websites show `Since YYYY`.

### Local development

Needs Python 3.11+ and nothing else:

```bash
python3 scripts/build_catalog.py                    # validate, fetch store data, write data/*.json
python3 scripts/build_catalog.py --refresh-missing  # fetch store data only for newly added apps
python3 scripts/build_catalog.py --offline          # same, using cached store data
python3 scripts/build_catalog.py --stamp-only       # stamp ?v=<hash> cache-busting queries only
python3 scripts/build_catalog.py --check            # validate only
python3 scripts/build_catalog.py --check --check-links --base-ref origin/master  # what the PR check runs
python3 -m http.server 8080                         # open http://localhost:8080
```

---

## Preview on GitHub Pages

Every push to `master` publishes a preview at **https://mark-yacoub.github.io/orthodox-apps/**, using [`.github/workflows/pages.yml`](.github/workflows/pages.yml). The preview also rebuilds daily to refresh ratings. It is marked `noindex`, so search engines skip it until launch.

One-time setup: go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

---

## Hosting (Cloudflare Pages, free)

1. Push this repository to GitHub.
2. In the Cloudflare Dashboard, go to **Workers & Pages** → **Create Application** → **Pages** → **Connect to Git**.
3. Settings:
   - **Framework preset**: `None`
   - **Build command**: `python3 scripts/build_catalog.py` (refreshes ratings on every deploy)
   - **Build output directory**: `/`
4. Add the custom domain `orthodoxapps.com`. SSL and the CDN are automatic.
