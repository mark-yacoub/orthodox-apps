#!/usr/bin/env python3
"""
OrthodoxApps catalog builder.

Reads apps/_categories.toml and every apps/<tradition>.toml file, validates
them, enriches each app with live App Store / Google Play data (rating,
downloads, icon, screenshots), and writes the files the website loads:

    data/resources.json   all apps
    data/meta.json        traditions (filter chips) and categories (sections)

Both are build outputs and are not committed; the deploy builds them.
Store data is cached in data/store_cache.json. If a store can't be reached,
the build falls back to the last good values instead of dropping them.

Usage:
    python3 scripts/build_catalog.py                   # validate + fetch store data + write
    python3 scripts/build_catalog.py --refresh-missing # fetch store data only for uncached apps
    python3 scripts/build_catalog.py --strict-store    # fail if a store-linked app has no data at all
    python3 scripts/build_catalog.py --offline         # validate + write using cached store data only
    python3 scripts/build_catalog.py --stamp-only      # stamp ?v=<hash> cache-busting queries only
    python3 scripts/build_catalog.py --check           # validate only; no network, no writes
    python3 scripts/build_catalog.py --check --check-links                      # also verify every link
    python3 scripts/build_catalog.py --check --check-links --base-ref origin/master
        # PR mode: dead links fail only for entries added/changed since the ref; others are warnings

Needs Python 3.11+ (tomllib) and nothing else.
"""

import argparse
import concurrent.futures
import datetime
import glob
import hashlib
import html
import json
import math
import os
import re
import subprocess
import sys
import tomllib
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APPS_DIR = os.path.join(ROOT, "apps")
DATA_DIR = os.path.join(ROOT, "data")
CSS_DIR = os.path.join(ROOT, "css")
JS_DIR = os.path.join(ROOT, "js")
INDEX_PATH = os.path.join(ROOT, "index.html")
CACHE_PATH = os.path.join(DATA_DIR, "store_cache.json")
CATEGORIES_PATH = os.path.join(APPS_DIR, "_categories.toml")
TEMPLATE_PATH = os.path.join(APPS_DIR, "_TEMPLATE.toml")
README_PATH = os.path.join(ROOT, "README.md")

FAMILIES = {
    "oriental": {"name": "Oriental Orthodox", "shortName": "Oriental"},
    "eastern": {"name": "Eastern Orthodox", "shortName": "Eastern"},
}
AUDIENCES = ("tradition", "oriental", "eastern", "orthodox", "christian")
CATEGORY_KEYS_REQUIRED = ("id", "name", "short_name", "icon")
CATEGORY_KEYS_OPTIONAL = ("icon_svg", "kind")
CATEGORY_SVGS = ("cross",)        # must match SVG_ICONS in js/util.js
CATEGORY_KINDS = ("devhub",)
LINK_KEYS = ("ios", "android", "web", "github", "docs")
REQUIRED = ("id", "title", "subtitle", "developer", "audience", "categories", "description", "links")
OPTIONAL = ("features", "since", "api", "screenshots", "icon", "tech_stack")
TRADITION_KEYS = ("name", "family", "color")
TRADITION_KEYS_OPTIONAL = ("short_name",)

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
ID_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
ITUNES_RE = re.compile(r"^https://apps\.apple\.com/(?:([a-z]{2})/)?.*/id(\d+)")
PLAY_RE = re.compile(r"^https://play\.google\.com/store/apps/details\?(?:.*&)?id=([\w.]+)")
JS_IMPORT_RE = re.compile(r"""(\b(?:from|import)\s+['"])(\./[^'"?]+\.js)(?:\?v=[0-9a-zA-Z_-]+)?(['"])""")
HTML_ASSET_RE = re.compile(r"""((?:href|src)=['"])((?:css|js)/[^'"?]+\.(?:css|js))(?:\?v=[0-9a-zA-Z_-]+)?(['"])""")


# --------------------------------------------------------------------------
# Loading & validation
# --------------------------------------------------------------------------

class Problems:
    def __init__(self):
        self.errors = []

    def add(self, where, msg):
        self.errors.append(f"{where}: {msg}")


def load_categories(problems):
    """Load and validate apps/_categories.toml. Returns the categories in display order."""
    rel = os.path.relpath(CATEGORIES_PATH, ROOT)
    try:
        with open(CATEGORIES_PATH, "rb") as f:
            doc = tomllib.load(f)
    except FileNotFoundError:
        problems.add(rel, "file is missing")
        return []
    except tomllib.TOMLDecodeError as e:
        problems.add(rel, f"invalid TOML: {e}")
        return []

    cats = doc.get("category", [])
    if not cats:
        problems.add(rel, "needs at least one [[category]]")
    seen, devhubs = set(), 0
    for i, c in enumerate(cats, 1):
        where = f"{rel} (category #{i}{', ' + c['id'] if isinstance(c.get('id'), str) else ''})"
        for k in CATEGORY_KEYS_REQUIRED:
            if not isinstance(c.get(k), str) or not c[k].strip():
                problems.add(where, f"'{k}' must be a non-empty string")
        for k in set(c) - set(CATEGORY_KEYS_REQUIRED + CATEGORY_KEYS_OPTIONAL):
            problems.add(where, f"unknown field '{k}'")
        cid = c.get("id")
        if isinstance(cid, str):
            if not ID_RE.match(cid):
                problems.add(where, "'id' must be lowercase kebab-case")
            if cid in seen:
                problems.add(where, f"duplicate id '{cid}'")
            seen.add(cid)
        # Icons are inserted into the page as text; keep them short and markup-free.
        icon = c.get("icon")
        if isinstance(icon, str) and (len(icon) > 4 or re.search(r"[<>&\"']", icon)):
            problems.add(where, "'icon' must be a single emoji (no HTML)")
        if "icon_svg" in c and c["icon_svg"] not in CATEGORY_SVGS:
            problems.add(where, f"'icon_svg' must be one of {list(CATEGORY_SVGS)}")
        if "kind" in c:
            if c["kind"] not in CATEGORY_KINDS:
                problems.add(where, f"'kind' must be one of {list(CATEGORY_KINDS)}")
            devhubs += c["kind"] == "devhub"
    if devhubs > 1:
        problems.add(rel, "at most one category may have kind = \"devhub\"")
    return cats


def check_category_docs(categories, problems):
    """Fail if a category is missing from the contributor docs, so they never drift."""
    try:
        with open(TEMPLATE_PATH, encoding="utf-8") as f:
            template = f.read()
        with open(README_PATH, encoding="utf-8") as f:
            readme = f.read()
    except FileNotFoundError as e:
        problems.add(os.path.relpath(e.filename, ROOT), "file is missing")
        return
    listed = set(re.findall(r"^#\s{3}([a-z0-9-]+)\s{2,}", template, re.M))
    for c in categories:
        cid, name = c.get("id"), c.get("name")
        if isinstance(cid, str) and cid not in listed:
            problems.add("apps/_TEMPLATE.toml", f"category '{cid}' is not listed in the categories comment")
        if isinstance(name, str) and name not in readme:
            problems.add("README.md", f"category '{name}' is not listed under Features")


def category_meta(c):
    """The category as the website sees it (camelCase, optional keys omitted)."""
    out = {"id": c["id"], "name": c["name"], "shortName": c["short_name"], "icon": c["icon"]}
    if "icon_svg" in c:
        out["iconSvg"] = c["icon_svg"]
    if "kind" in c:
        out["kind"] = c["kind"]
    return out


def load_tradition_files(problems):
    traditions, apps = [], []
    paths = sorted(p for p in glob.glob(os.path.join(APPS_DIR, "*.toml"))
                   if not os.path.basename(p).startswith("_"))
    if not paths:
        problems.add("apps/", "no tradition files found")
    for path in paths:
        rel = os.path.relpath(path, ROOT)
        tid = os.path.splitext(os.path.basename(path))[0]
        try:
            with open(path, "rb") as f:
                doc = tomllib.load(f)
        except tomllib.TOMLDecodeError as e:
            problems.add(rel, f"invalid TOML: {e}")
            continue

        t = doc.get("tradition")
        if not isinstance(t, dict):
            problems.add(rel, "missing [tradition] table (name, family, color)")
            continue
        for k in TRADITION_KEYS:
            if k not in t:
                problems.add(rel, f"[tradition] is missing '{k}'")
        for k in set(t) - set(TRADITION_KEYS + TRADITION_KEYS_OPTIONAL):
            problems.add(rel, f"[tradition] has unknown field '{k}'")
        if "name" in t and (not isinstance(t["name"], str) or not t["name"].strip()):
            problems.add(rel, "[tradition].name must be a non-empty string")
        if "short_name" in t and (not isinstance(t["short_name"], str) or not t["short_name"].strip()):
            problems.add(rel, "[tradition].short_name must be a non-empty string")
        if t.get("family") not in FAMILIES:
            problems.add(rel, f"[tradition].family must be one of {list(FAMILIES)}")
        if "color" in t and not COLOR_RE.match(str(t["color"])):
            problems.add(rel, "[tradition].color must look like #RRGGBB")
        if not ID_RE.match(tid):
            problems.add(rel, "file name must be lowercase kebab-case, e.g. 'indian.toml'")
        name = t.get("name", tid)
        short_name = t.get("short_name", name)
        traditions.append({"id": tid, "name": name, "shortName": short_name,
                           "family": t.get("family"), "color": t.get("color", "#94A3B8")})

        unknown_top = set(doc) - {"tradition", "app"}
        if unknown_top:
            problems.add(rel, f"unexpected top-level keys {sorted(unknown_top)}; every entry must start with [[app]]")
        for i, app in enumerate(doc.get("app", []), 1):
            app["_file"] = rel
            app["_where"] = f"{rel} (app #{i}{', ' + app['id'] if isinstance(app.get('id'), str) else ''})"
            app["_tradition"] = tid
            apps.append(app)
    fam_order = list(FAMILIES)
    traditions.sort(key=lambda t: (fam_order.index(t["family"]) if t["family"] in fam_order else 99, t["id"]))
    return traditions, apps


def is_url(v):
    return isinstance(v, str) and re.match(r"^https?://[^\s]+$", v) is not None


def validate_app(app, category_ids, problems):
    w = app["_where"]
    for k in REQUIRED:
        if k not in app:
            problems.add(w, f"missing required field '{k}'")
    for k in app:
        if not k.startswith("_") and k not in REQUIRED + OPTIONAL:
            problems.add(w, f"unknown field '{k}' (allowed: {', '.join(REQUIRED + OPTIONAL)})")

    for k in ("id", "title", "subtitle", "developer", "description"):
        if k in app and (not isinstance(app[k], str) or not app[k].strip()):
            problems.add(w, f"'{k}' must be a non-empty string")
    if isinstance(app.get("id"), str) and not ID_RE.match(app["id"]):
        problems.add(w, "'id' must be lowercase kebab-case, e.g. 'my-app'")
    if isinstance(app.get("subtitle"), str) and len(app["subtitle"]) > 90:
        problems.add(w, "'subtitle' should be one short line (90 characters max)")

    if "audience" in app and app["audience"] not in AUDIENCES:
        problems.add(w, f"'audience' must be one of {list(AUDIENCES)}")

    cats = app.get("categories")
    if "categories" in app:
        if not isinstance(cats, list) or not 1 <= len(cats) <= 2:
            problems.add(w, "'categories' must list 1 primary category, plus at most 1 secondary")
        else:
            for c in cats:
                if c not in category_ids:
                    problems.add(w, f"unknown category '{c}' (allowed: {', '.join(category_ids)})")
            if len(set(cats)) != len(cats):
                problems.add(w, "'categories' has duplicates")

    feats = app.get("features", [])
    if not isinstance(feats, list) or not all(isinstance(x, str) and x.strip() for x in feats):
        problems.add(w, "'features' must be a list of strings")
    elif len(feats) > 6:
        problems.add(w, "'features' should have at most 6 items")

    if "since" in app:
        year = datetime.date.today().year
        if not isinstance(app["since"], int) or not 1900 <= app["since"] <= year:
            problems.add(w, f"'since' must be a year between 1900 and {year}")
    if "api" in app and not isinstance(app["api"], bool):
        problems.add(w, "'api' must be true or false")
    if "tech_stack" in app and not (isinstance(app["tech_stack"], list) and all(isinstance(x, str) for x in app["tech_stack"])):
        problems.add(w, "'tech_stack' must be a list of strings")

    links = app.get("links")
    if "links" in app:
        if not isinstance(links, dict) or not links:
            problems.add(w, "[app.links] needs at least one link")
        else:
            for k, v in links.items():
                if k not in LINK_KEYS:
                    problems.add(w, f"unknown link '{k}' (allowed: {', '.join(LINK_KEYS)})")
                elif not is_url(v):
                    problems.add(w, f"link '{k}' is not a valid http(s) URL")
            if "ios" in links and is_url(links["ios"]) and not ITUNES_RE.match(links["ios"]):
                problems.add(w, "'ios' must be an App Store link ending in /id<number>, e.g. https://apps.apple.com/app/my-app/id123456789")
            if "android" in links and is_url(links["android"]) and not PLAY_RE.match(links["android"]):
                problems.add(w, "'android' must be a Google Play link like https://play.google.com/store/apps/details?id=com.example.app")

    shots = app.get("screenshots", [])
    if not isinstance(shots, list):
        problems.add(w, "'screenshots' must be a list of image URLs")
    else:
        for s in shots:
            if not (is_url(s) or (isinstance(s, str) and os.path.isfile(os.path.join(ROOT, s)))):
                problems.add(w, f"screenshot '{s}' is not a URL or an existing file in the repo")
    if "icon" in app and not (is_url(app["icon"]) or os.path.isfile(os.path.join(ROOT, str(app["icon"])))):
        problems.add(w, "'icon' must be an image URL or an existing file in the repo")


def validate_all(traditions, apps, category_ids, problems):
    seen = {}
    for app in apps:
        validate_app(app, category_ids, problems)
        aid = app.get("id")
        if isinstance(aid, str):
            if aid in seen:
                problems.add(app["_where"], f"duplicate id '{aid}' (already used in {seen[aid]})")
            seen[aid] = app["_file"]
    tids = [t["id"] for t in traditions]
    if set(tids) & set(FAMILIES) or set(tids) & {"all", "orthodox", "christian", "tradition"}:
        problems.add("apps/", "tradition file names must not be 'oriental', 'eastern', 'all', 'orthodox', 'christian' or 'tradition'")


# --------------------------------------------------------------------------
# Store data
# --------------------------------------------------------------------------

def http_get(url, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-US,en;q=0.9"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


# Storefronts tried, in order, when an app has no ratings (or isn't listed) in the first one.
ITUNES_COUNTRIES = ("us", "gb", "ca", "au", "eg", "et", "am", "ru", "gr", "lb", "in", "de", "se", "nl", "fr")


def fetch_itunes(key):
    """key is '<id>' or '<id>@<country>' (country taken from an apps.apple.com/<cc>/ link)."""
    track_id, _, first = key.partition("@")
    countries = ([first] if first else []) + [c for c in ITUNES_COUNTRIES if c != first]
    found = None
    for cc in countries:
        data = json.loads(http_get(f"https://itunes.apple.com/lookup?id={track_id}&country={cc}"))
        if not data.get("resultCount"):
            continue
        r = data["results"][0]
        entry = {
            "rating": r.get("averageUserRating"),
            "ratingCount": r.get("userRatingCount") or 0,
            "icon": r.get("artworkUrl512") or r.get("artworkUrl100"),
            "screenshots": r.get("screenshotUrls") or r.get("ipadScreenshotUrls") or [],
            "released": (r.get("releaseDate") or "")[:4] or None,
            "country": cc,
        }
        found = found or entry
        if entry["ratingCount"]:
            if not found["ratingCount"]:
                entry["screenshots"] = entry["screenshots"] or found["screenshots"]
            return entry
    if not found:
        raise ValueError(f"not listed in any of these App Store countries: {', '.join(countries)}")
    return found


def itunes_key(m):
    return m.group(2) + (f"@{m.group(1)}" if m.group(1) else "")


def fetch_play(package):
    page = http_get(f"https://play.google.com/store/apps/details?id={package}&hl=en_US&gl=US")
    out = {"rating": None, "ratingCount": 0, "downloads": None, "icon": None, "screenshots": []}
    m = re.search(r'"aggregateRating":\{[^}]*"ratingValue":"([\d.]+)"[^}]*"ratingCount":"(\d+)"', page)
    if m:
        out["rating"], out["ratingCount"] = float(m.group(1)), int(m.group(2))
    m = re.search(r'>([\d.,]+[KMB]?\+)</div><div[^>]*>Downloads<', page)
    if m:
        out["downloads"] = m.group(1)
    m = re.search(r'<meta property="og:image" content="([^"]+)"', page)
    if m:
        out["icon"] = html.unescape(m.group(1)).split("=")[0] + "=s512"
    for src in re.findall(r'<img src="(https://play-lh\.googleusercontent\.com/[^"=]+)=[^"]*"[^>]*alt="Screenshot image"', page):
        if src not in out["screenshots"]:
            out["screenshots"].append(src)
    out["screenshots"] = [s + "=w720-h1280" for s in out["screenshots"][:8]]
    if not out["rating"] and not out["downloads"]:
        raise ValueError("could not read rating or downloads from the Play page")
    return out


def refresh_store_cache(apps, cache, offline, refresh_missing=False):
    """Update cache in place. Returns "store id: reason" for every store link left with no data."""
    jobs = {}
    for app in apps:
        links = app.get("links", {})
        if m := ITUNES_RE.match(links.get("ios", "")):
            jobs[("itunes", itunes_key(m))] = fetch_itunes
        if m := PLAY_RE.match(links.get("android", "")):
            jobs[("play", m.group(1))] = fetch_play
    # forget store data for apps that are no longer in the catalog
    for store in ("itunes", "play"):
        keep = {sid for (st, sid) in jobs if st == store}
        cache[store] = {k: v for k, v in cache.get(store, {}).items() if k in keep}

    to_fetch = {} if offline else {
        k: fn for k, fn in jobs.items() if not (refresh_missing and k[1] in cache.get(k[0], {}))}
    reasons = {}
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(fn, key[1]): key for key, fn in to_fetch.items()}
        for fut in concurrent.futures.as_completed(futures):
            store, sid = futures[fut]
            try:
                entry = fut.result()
                entry["fetched"] = now
                cache.setdefault(store, {})[sid] = entry
            except Exception as e:  # keep the last good cached value
                had = "using cached data" if sid in cache.get(store, {}) else "no cached data"
                print(f"  ! {store} {sid}: {e} ({had})", file=sys.stderr)
                reasons[(store, sid)] = str(e)
    return [f"{store} {sid}: {reasons.get((store, sid), 'not in data/store_cache.json')}"
            for (store, sid) in sorted(jobs) if sid not in cache.get(store, {})]


# --------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------

def parse_count(s):
    """'500K+' -> 500000"""
    if not s:
        return 0
    m = re.match(r"([\d.,]+)\s*([KMB]?)", s.replace(",", ""))
    if not m:
        return 0
    return int(float(m.group(1)) * {"": 1, "K": 1e3, "M": 1e6, "B": 1e9}[m.group(2)])


def short_count(n):
    for div, suf in ((1e6, "M"), (1e3, "K")):
        if n >= div:
            v = n / div
            return f"{v:.1f}".rstrip("0").rstrip(".") + suf
    return str(int(n))


def build_resource(app, cache):
    links = app["links"]
    ios_id = (itunes_key(m) if (m := ITUNES_RE.match(links.get("ios", ""))) else None)
    play_id = (m.group(1) if (m := PLAY_RE.match(links.get("android", ""))) else None)
    it = cache.get("itunes", {}).get(ios_id) if ios_id else None
    pl = cache.get("play", {}).get(play_id) if play_id else None

    platforms = [p for p in ("ios", "android", "web") if p in links]
    if app.get("api"):
        platforms.append("api")

    res = {
        "id": app["id"],
        "title": app["title"],
        "subtitle": app["subtitle"],
        "tradition": app["_tradition"],
        "audience": app["audience"],
        "categories": app["categories"],
        "platforms": platforms,
        "links": {k: links[k] for k in LINK_KEYS if k in links},
        "developer": app["developer"],
        "description": app["description"],
        "features": app.get("features", []),
    }
    if app.get("tech_stack"):
        res["techStack"] = app["tech_stack"]

    # Rating: combined across both stores, weighted by number of ratings.
    ratings = [(s["rating"], s.get("ratingCount") or 0) for s in (it, pl) if s and s.get("rating")]
    total = sum(c for _, c in ratings)
    if ratings and total > 0:
        rating = sum(r * c for r, c in ratings) / total
        downloads = (pl or {}).get("downloads")
        res["metrics"] = f"★ {rating:.1f} ({downloads} downloads)" if downloads else f"★ {rating:.1f} ({short_count(total)} ratings)"
        # Popularity: Play downloads if known, else estimate from rating count.
        reach = parse_count(downloads) or total * 50
        res["popularityScore"] = round(math.log10(max(reach, 1)) + rating / 5, 3)

    year = app.get("since") or (it or {}).get("released")
    if year:
        res["yearEstablished"] = int(year)

    # Images: explicit in TOML > assets/ folder > App Store > Google Play
    icon_asset = f"assets/icons/{app['id']}.png"
    shots_dir = os.path.join(ROOT, "assets", "screenshots", app["id"])
    asset_shots = sorted(f for f in os.listdir(shots_dir)
                         if f.lower().endswith((".png", ".jpg", ".jpeg", ".webp"))) if os.path.isdir(shots_dir) else []
    res["iconUrl"] = (app.get("icon")
                      or (icon_asset if os.path.isfile(os.path.join(ROOT, icon_asset)) else None)
                      or (it or {}).get("icon") or (pl or {}).get("icon"))
    res["screenshots"] = (app.get("screenshots")
                          or [f"assets/screenshots/{app['id']}/{f}" for f in asset_shots]
                          or (it or {}).get("screenshots") or (pl or {}).get("screenshots") or [])
    if not res["iconUrl"]:
        del res["iconUrl"]
    return res


def changed_app_ids(apps, base_ref, problems):
    """Ids of apps that are new or edited compared to base_ref (a git ref such as origin/master)."""
    try:
        subprocess.run(["git", "rev-parse", "--verify", "--quiet", f"{base_ref}^{{commit}}"],
                       cwd=ROOT, check=True, capture_output=True)
    except (OSError, subprocess.CalledProcessError):
        problems.add("--base-ref", f"git ref '{base_ref}' not found (in CI, check out with fetch-depth: 0)")
        return set()

    base = {}
    for rel in sorted({a["_file"] for a in apps}):
        shown = subprocess.run(["git", "show", f"{base_ref}:{rel}"], cwd=ROOT, capture_output=True)
        if shown.returncode != 0:
            continue  # file is new in this change, so all its apps count as changed
        try:
            doc = tomllib.loads(shown.stdout.decode("utf-8"))
        except tomllib.TOMLDecodeError:
            continue
        for app in doc.get("app", []):
            if isinstance(app.get("id"), str):
                base[app["id"]] = app

    def public(app):
        return {k: v for k, v in app.items() if not k.startswith("_")}

    return {a["id"] for a in apps if a.get("id") not in base or public(a) != base[a["id"]]}


def check_links(apps, strict_ids=None):
    """Probe every link. Returns (errors, warnings).

    With strict_ids, only dead links in those apps are errors; the rest are warnings,
    so one contributor's PR is never blocked by someone else's site going down.
    """
    urls = {(a["_where"], a["id"], k, v) for a in apps for k, v in a.get("links", {}).items() if is_url(v)}

    def probe(item):
        where, _, k, url = item
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA}, method="GET")
            with urllib.request.urlopen(req, timeout=15):
                pass
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return f"{where}: link '{k}' returns HTTP {e.code}: {url}"
            # 403/429/5xx: many sites block bots, so these are not treated as failures
        except Exception as e:
            return f"{where}: link '{k}' is unreachable ({e.__class__.__name__}): {url}"
        return None

    items = sorted(urls)
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        results = list(pool.map(probe, items))
    errors, warnings = [], []
    for (_, app_id, _, _), msg in zip(items, results):
        if msg:
            (errors if strict_ids is None or app_id in strict_ids else warnings).append(msg)
    return errors, warnings


# --------------------------------------------------------------------------
# Asset cache-busting
# --------------------------------------------------------------------------

def strip_js_import_versions(text):
    return JS_IMPORT_RE.sub(r"\g<1>\g<2>\g<3>", text)


def compute_asset_hash():
    """Return a short sha256 content hash over all CSS and JS assets (ignoring existing ?v= stamps)."""
    h = hashlib.sha256()
    css_paths = sorted(glob.glob(os.path.join(CSS_DIR, "*.css")))
    js_paths = sorted(glob.glob(os.path.join(JS_DIR, "*.js")))
    for path in css_paths + js_paths:
        rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
        with open(path, encoding="utf-8") as f:
            content = f.read()
        if path.endswith(".js"):
            content = strip_js_import_versions(content)
        h.update(rel.encode("utf-8"))
        h.update(b"\0")
        h.update(content.encode("utf-8"))
        h.update(b"\0")
    return h.hexdigest()[:10]


def stamp_assets():
    """Stamp ?v=<hash> onto CSS/JS references in index.html and relative imports in js/*.js."""
    asset_hash = compute_asset_hash()
    updated = 0

    for path in sorted(glob.glob(os.path.join(JS_DIR, "*.js"))):
        with open(path, encoding="utf-8") as f:
            original = f.read()
        stamped = JS_IMPORT_RE.sub(rf"\g<1>\g<2>?v={asset_hash}\g<3>", original)
        if stamped != original:
            with open(path, "w", encoding="utf-8") as f:
                f.write(stamped)
            updated += 1

    if os.path.isfile(INDEX_PATH):
        with open(INDEX_PATH, encoding="utf-8") as f:
            original = f.read()
        stamped = HTML_ASSET_RE.sub(rf"\g<1>\g<2>?v={asset_hash}\g<3>", original)
        if stamped != original:
            with open(INDEX_PATH, "w", encoding="utf-8") as f:
                f.write(stamped)
            updated += 1

    return asset_hash, updated


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="validate only; no network, no writes")
    ap.add_argument("--check-links", action="store_true", help="with --check: also verify every link responds")
    ap.add_argument("--base-ref", metavar="REF",
                    help="with --check-links: only fail on dead links in apps added/changed since this git ref")
    ap.add_argument("--offline", action="store_true", help="don't contact the stores; use data/store_cache.json")
    ap.add_argument("--refresh-missing", action="store_true", help="only fetch store data for apps not in data/store_cache.json")
    ap.add_argument("--strict-store", action="store_true", help="fail if a store-linked app ends up with no store data")
    ap.add_argument("--stamp-only", action="store_true",
                    help="only stamp ?v=<hash> cache-busting queries in index.html and js/*.js")
    args = ap.parse_args()

    if args.stamp_only:
        asset_hash, updated = stamp_assets()
        print(f"✓ Stamped asset version v={asset_hash} ({updated} file(s) updated)")
        return

    problems = Problems()
    categories = load_categories(problems)
    check_category_docs(categories, problems)
    traditions, apps = load_tradition_files(problems)
    validate_all(traditions, apps, [c["id"] for c in categories if isinstance(c.get("id"), str)], problems)
    warnings = []
    if args.check and args.check_links and not problems.errors:
        strict_ids = changed_app_ids(apps, args.base_ref, problems) if args.base_ref else None
        if not problems.errors:
            if strict_ids is not None:
                print(f"  checking links; failures count only for changed apps: {', '.join(sorted(strict_ids)) or '(none)'}")
            errors, warnings = check_links(apps, strict_ids)
            problems.errors += errors

    for w in warnings:
        print(f"  ! warning (not caused by this change): {w}", file=sys.stderr)
    if problems.errors:
        print(f"✗ Found {len(problems.errors)} problem(s):\n", file=sys.stderr)
        for e in problems.errors:
            print(f"  - {e}", file=sys.stderr)
        sys.exit(1)

    by_trad = {}
    for a in apps:
        by_trad[a["_tradition"]] = by_trad.get(a["_tradition"], 0) + 1
    print(f"✓ {len(apps)} apps across {len(traditions)} traditions are valid: "
          + ", ".join(f"{t['id']} {by_trad.get(t['id'], 0)}" for t in traditions))
    if args.check:
        return

    cache = {}
    if os.path.exists(CACHE_PATH):
        with open(CACHE_PATH, encoding="utf-8") as f:
            cache = json.load(f)
    missing_failures = refresh_store_cache(apps, cache, args.offline, args.refresh_missing)
    if args.strict_store and missing_failures:
        print(f"✗ {len(missing_failures)} store-linked app(s) have no store data (check the App Store / Google Play links):",
              file=sys.stderr)
        for m in missing_failures:
            print(f"  - {m}", file=sys.stderr)
        sys.exit(1)

    resources = [build_resource(a, cache) for a in apps]
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(CACHE_PATH, "w", encoding="utf-8") as f:
        json.dump(cache, f, indent=2, ensure_ascii=False, sort_keys=True)
    with open(os.path.join(DATA_DIR, "resources.json"), "w", encoding="utf-8") as f:
        json.dump(resources, f, indent=2, ensure_ascii=False)
    with open(os.path.join(DATA_DIR, "meta.json"), "w", encoding="utf-8") as f:
        json.dump({"families": [{"id": k, "name": v["name"], "shortName": v["shortName"]} for k, v in FAMILIES.items()],
                   "traditions": traditions,
                   "categories": [category_meta(c) for c in categories]}, f, indent=2, ensure_ascii=False)
    asset_hash, updated = stamp_assets()
    no_img = [r["id"] for r in resources if not r["screenshots"]]
    print(f"✓ Wrote data/resources.json ({len(resources)} apps) and data/meta.json (assets v={asset_hash}, {updated} stamped)")
    if no_img:
        print(f"  note: no screenshots for: {', '.join(no_img)}")


if __name__ == "__main__":
    main()
