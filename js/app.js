/**
 * OrthodoxApps — Client Application Bootstrap
 * Handles data fetching, OS auto-detection, smart sorting, tradition filtering without hashes,
 * card rendering with aspect-ratio screenshots, and per-API developer sandbox.
 */

// Built-in SVG icons a category can use via `icon_svg` in apps/_categories.toml.
// Keep the keys in sync with CATEGORY_SVGS in scripts/build_catalog.py.
const crossSvg = size => `<svg class="scripture-cross-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M11 2v6H5v3h6v11h2V11h6V8h-6V2h-2z"/></svg>`;
const SVG_ICONS = {
  cross: { section: crossSvg(18), chip: crossSvg(14) }
};

// Filled from data/meta.json (generated from apps/_categories.toml by scripts/build_catalog.py).
const DEVHUB_SECTION_ID = 'developer-hub';
let CATEGORIES = [];      // card-grid categories, in display order
let DEVHUB = null;        // the category with kind = "devhub", if any
let SECTION_IDS = [];     // every section, in display order (for scroll-spy)

// Filled from data/meta.json (generated from the [tradition] table of each apps/<tradition>.toml).
const TRADITION_LABELS = { all: 'All Traditions' };
const FAMILY_IDS = [];            // e.g. ['oriental', 'eastern']
const TRADITION_FAMILY = {};      // e.g. { coptic: 'oriental', greek: 'eastern' }

// Optional code examples keyed by resource id from data/resources.json
const API_SNIPPETS = {
  'coptic-dictionary-online': {
    curl: `# Query Coptic Dictionary for headword 'ⲛⲟⲩⲧⲉ' (God)\ncurl -X GET "https://coptic-dictionary.org/results.cgi?quick_search=%E2%B2%9B%E2%B2%8F%E2%B2%A9%E2%B2%A5%E2%B2%85"`,
    js: `// Query Coptic Dictionary in JavaScript\nconst word = encodeURIComponent('ⲛⲟⲩⲧⲉ');\nconst response = await fetch(\`https://coptic-dictionary.org/results.cgi?quick_search=\${word}\`);\nconst html = await response.text();\nconsole.log('Result received, length:', html.length);`,
    python: `# Search Coptic Dictionary in Python\nimport urllib.request, urllib.parse\n\nparams = urllib.parse.urlencode({"quick_search": "ⲛⲟⲩⲧⲉ"})\nurl = f"https://coptic-dictionary.org/results.cgi?{params}"\nwith urllib.request.urlopen(url) as resp:\n    print("Response status:", resp.status)`
  },
  'beta-masaheft': {
    curl: `# Query Beta Masaheft DTS root collections\ncurl -X GET "https://betamasaheft.eu/api/dts/collections" \\\n  -H "Accept: application/ld+json"`,
    js: `// Fetch Ge'ez manuscript collections\nconst response = await fetch('https://betamasaheft.eu/api/dts/collections', {\n  headers: { 'Accept': 'application/ld+json' }\n});\nconst collections = await response.json();\nconsole.log(collections);`,
    python: `# Query Ethiopic manuscripts DTS API in Python\nimport urllib.request, json\n\nurl = "https://betamasaheft.eu/api/dts/collections"\nreq = urllib.request.Request(url, headers={"Accept": "application/ld+json"})\nwith urllib.request.urlopen(req) as resp:\n    data = json.loads(resp.read().decode())\n    print("Collections:", data.get("title"))`
  },
  'orthocal-info': {
    curl: `# Query daily lectionary and fasting rules for today\ncurl -X GET "https://orthocal.info/api/gregorian/today/" \\\n  -H "Accept: application/json"`,
    js: `// Fetch today's readings and fasting status\nconst response = await fetch('https://orthocal.info/api/gregorian/today/');\nconst calendarDay = await response.json();\nconsole.log(calendarDay.summary_title, calendarDay.fast_level_desc);`,
    python: `# Fetch Orthodox calendar and readings in Python\nimport urllib.request, json\n\nurl = "https://orthocal.info/api/gregorian/today/"\nwith urllib.request.urlopen(url) as resp:\n    data = json.loads(resp.read().decode())\n    print("Title:", data.get("summary_title"))\n    print("Fast:", data.get("fast_level_desc"))`
  },
  'toutbabahator': {
    curl: `# Fetch today's Katameros readings JSON feed\ncurl -X GET "https://toutbabahator.com/toutbabahator.php?choice=readings" \\\n  -H "Accept: application/json"`,
    js: `// Fetch ToutBabaHator readings feed in JavaScript\nconst response = await fetch('https://toutbabahator.com/toutbabahator.php?choice=readings');\nconst readings = await response.json();\nconsole.log(readings);`,
    python: `# Fetch ToutBabaHator Synaxarium in Python\nimport urllib.request, json\n\nurl = "https://toutbabahator.com/toutbabahator.php?choice=synaxar"\nwith urllib.request.urlopen(url) as resp:\n    data = json.loads(resp.read().decode())\n    print(f"Loaded {len(data)} commemorations")`
  },
  'katameros-api': {
    curl: `# Fetch English Katameros readings for a specific date\ncurl -X GET "https://api.katameros.app/readings/gregorian/04-09-2026?languageId=2" \\\n  -H "Accept: application/json"`,
    js: `// Fetch Katameros readings in JavaScript\nconst response = await fetch('https://api.katameros.app/readings/gregorian/04-09-2026?languageId=2');\nconst readings = await response.json();\nconsole.log(readings);`,
    python: `# Fetch Katameros readings in Python\nimport urllib.request, json\n\nurl = "https://api.katameros.app/readings/gregorian/04-09-2026?languageId=2"\nwith urllib.request.urlopen(url) as resp:\n    print(json.loads(resp.read().decode()))`
  },
  'coptic-io': {
    curl: `# Fetch today's Coptic readings with full verse text\ncurl -X GET "https://api.coptic.io/api/readings/today?detailed=true" \\\n  -H "Accept: application/json"`,
    js: `// Fetch today's Coptic readings in JavaScript\nconst response = await fetch('https://api.coptic.io/api/readings/today?detailed=true');\nconst data = await response.json();\nconsole.log(data);`,
    python: `# Fetch Coptic calendar info in Python\nimport urllib.request, json\n\nurl = "https://api.coptic.io/api/calendar/today"\nreq = urllib.request.Request(url, headers={"Accept": "application/json"})\nwith urllib.request.urlopen(req) as resp:\n    print(json.loads(resp.read().decode()))`
  },
  'sedra-srophe': {
    curl: `# Query SEDRA API for Syriac root 'ܐܠܗ' (God)\ncurl -X GET "https://sedra.bethmardutho.org/api/root/%DC%90%DC%9F%DC%97" \\\n  -H "Accept: application/json"`,
    js: `// Query SEDRA Syriac database in JavaScript\nconst response = await fetch('https://sedra.bethmardutho.org/api/word/ܐܠܗܐ', {\n  headers: { 'Accept': 'application/json' }\n});\nconst lexData = await response.json();\nconsole.log(lexData);`,
    python: `# Query SEDRA Syriac API in Python\nimport urllib.request, json\n\nurl = "https://sedra.bethmardutho.org/api/root/%DC%90%DC%9F%DC%97"\nreq = urllib.request.Request(url, headers={"Accept": "application/json"})\nwith urllib.request.urlopen(req) as resp:\n    print(json.loads(resp.read().decode()))`
  }
};

let allResources = [];
let activeTradition = 'all';
let activeApiId = null;
let activeCodeLang = 'curl';
let clientOS = 'desktop';

// Detect visitor operating system
function detectOS() {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  if (/android/i.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) return 'ios';
  if (/Macintosh|Mac OS X/.test(ua)) return 'macos';
  return 'desktop';
}

// Smart OS-based sorting with Oldest-First ordering for websites/APIs
function sortResourcesForDevice(resources, os) {
  return [...resources].sort((a, b) => {
    // 1. Android visitors: prioritize Android/Web apps over iOS-only apps
    if (os === 'android') {
      const aHasAndroid = a.platforms.includes('android') || a.platforms.includes('web') || a.platforms.includes('api');
      const bHasAndroid = b.platforms.includes('android') || b.platforms.includes('web') || b.platforms.includes('api');
      if (aHasAndroid && !bHasAndroid) return -1;
      if (!aHasAndroid && bHasAndroid) return 1;
    }

    // 2. iOS visitors: prioritize iOS/Web apps over Android-only apps
    if (os === 'ios') {
      const aHasIOS = a.platforms.includes('ios') || a.platforms.includes('web') || a.platforms.includes('api');
      const bHasIOS = b.platforms.includes('ios') || b.platforms.includes('web') || b.platforms.includes('api');
      if (aHasIOS && !bHasIOS) return -1;
      if (!aHasIOS && bHasIOS) return 1;
    }

    const aHasMetrics = Boolean(a.metrics);
    const bHasMetrics = Boolean(b.metrics);

    // If both have store metrics (mobile apps), sort by popularity score descending
    if (aHasMetrics && bHasMetrics) {
      const aScore = a.popularityScore !== undefined ? a.popularityScore : 0;
      const bScore = b.popularityScore !== undefined ? b.popularityScore : 0;
      return bScore - aScore;
    }

    // If both are websites / dev APIs (no store metrics), sort Oldest First (yearEstablished ascending)
    if (!aHasMetrics && !bHasMetrics) {
      const aYear = a.yearEstablished || 9999;
      const bYear = b.yearEstablished || 9999;
      return aYear - bYear;
    }

    // Apps with store metrics come first, followed by websites ordered oldest first
    return aHasMetrics ? -1 : 1;
  });
}

// Determine if resource matches selected tradition filter.
//   resource.tradition = the tradition file it was added to (who made it)
//   resource.audience  = tradition | oriental | eastern | orthodox | christian (who it is for)
function matchesTradition(resource, selectedTradition) {
  if (selectedTradition === 'all') return true;

  const creator = resource.tradition;
  const audience = resource.audience || 'tradition';

  // 1. Pan-Orthodox and pan-Christian apps appear under every filter
  if (audience === 'orthodox' || audience === 'christian') return true;

  // 2. Family filters (Oriental / Eastern): apps made in that family, or aimed at the whole family
  if (FAMILY_IDS.includes(selectedTradition)) {
    return TRADITION_FAMILY[creator] === selectedTradition || audience === selectedTradition;
  }

  // 3. A single tradition: apps made in it, or aimed at its whole family
  return creator === selectedTradition || audience === TRADITION_FAMILY[selectedTradition];
}

// Render the family + tradition chips from data/meta.json
function renderTraditionChips(meta) {
  const container = document.querySelector('.tradition-container');
  if (!container) return;
  const chip = (id, label, dotStyle) => `
      <button class="tradition-chip" data-tradition="${escapeHtml(id)}">
        <span class="tradition-dot" style="${dotStyle}"></span>
        ${escapeHtml(label)}
      </button>`;
  let html = chip('all', 'All Traditions', 'background: var(--accent-gold, #D4AF37);');
  meta.families.forEach(f => {
    FAMILY_IDS.push(f.id);
    TRADITION_LABELS[f.id] = f.name;
    html += chip(f.id, f.name, `background: var(--${escapeHtml(f.id)}-color);`);
  });
  meta.traditions.forEach(t => {
    TRADITION_FAMILY[t.id] = t.family;
    TRADITION_LABELS[t.id] = t.name;
    html += chip(t.id, t.name, `background: ${escapeHtml(t.color)};`);
  });
  container.innerHTML = html;
}

const sectionIdFor = c => (c.kind === 'devhub' ? DEVHUB_SECTION_ID : `category-${c.id}`);

// Icon markup for a category. Emoji are escaped; SVGs come only from the built-in SVG_ICONS.
function categoryIconHtml(c, size) {
  const svg = c.iconSvg && SVG_ICONS[c.iconSvg];
  return svg ? svg[size] : escapeHtml(c.icon);
}

// Load categories from data/meta.json. Throws if they are missing, so a stale or
// broken meta.json shows the load-error message instead of an empty page.
function initCategories(rawCategories) {
  if (!Array.isArray(rawCategories) || rawCategories.length === 0) {
    throw new Error('data/meta.json has no categories (rebuild with scripts/build_catalog.py)');
  }
  CATEGORIES = rawCategories.filter(c => c.kind !== 'devhub');
  DEVHUB = rawCategories.find(c => c.kind === 'devhub') || null;
  SECTION_IDS = rawCategories.map(sectionIdFor);
}

// Render the category chips: card-grid categories in file order, then the Developer APIs panel
function renderCategoryChips() {
  const container = document.getElementById('category-container');
  if (!container) return;

  const ordered = DEVHUB ? [...CATEGORIES, DEVHUB] : CATEGORIES;
  const chips = ordered.map(c => ({
    sectionId: sectionIdFor(c),
    label: c.shortName,
    icon: categoryIconHtml(c, 'chip')
  }));

  container.innerHTML = chips.map((c, idx) => `
      <button class="category-chip${idx === 0 ? ' active' : ''}" data-category="${escapeHtml(c.sectionId)}">
        <span class="category-chip-icon" aria-hidden="true">${c.icon}</span>
        <span>${escapeHtml(c.label)}</span>
      </button>`).join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Render fallback icon SVG
function getIconSvg() {
  return `
    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
      <path d="M11 2v6H5v4h6v10h2V12h6V8h-6V2h-2z" />
    </svg>
  `;
}

// Render App Card
function renderCard(resource) {
  const title = escapeHtml(resource.title);
  const developer = escapeHtml(resource.developer);
  const id = escapeHtml(resource.id);
  const links = resource.links || {};

  // Action buttons (all with uniform styling)
  let actionButtonsHtml = '';
  if (links.ios) {
    actionButtonsHtml += `
      <a href="${escapeHtml(links.ios)}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.64-.78 1.08-1.86.96-2.95-1 .04-2.14.67-2.81 1.45-.58.67-1.1 1.76-.96 2.82 1.12.09 2.18-.56 2.81-1.32z"/></svg>
        App Store
      </a>
    `;
  }
  if (links.android) {
    actionButtonsHtml += `
      <a href="${escapeHtml(links.android)}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M3 20.5v-17c0-.83.67-1.5 1.5-1.5.38 0 .73.14 1 .38l12.75 8.5c.67.44.75 1.39.2 1.93l-13.95 9.3c-.27.18-.62.29-1 .29-.83 0-1.5-.67-1.5-1.5z"/></svg>
        Google Play
      </a>
    `;
  }
  if (links.web) {
    actionButtonsHtml += `
      <a href="${escapeHtml(links.web)}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
        Open Web
      </a>
    `;
  }
  if (links.github) {
    actionButtonsHtml += `
      <a href="${escapeHtml(links.github)}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.1-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"/></svg>
        GitHub Repo
      </a>
    `;
  }
  if (links.docs) {
    actionButtonsHtml += `
      <a href="${escapeHtml(links.docs)}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
        API Docs
      </a>
    `;
  }

  // Screenshot strip with delegated lightbox carousel trigger
  let screenshotsHtml = '';
  if (resource.screenshots && resource.screenshots.length > 0) {
    const screenshotImgs = resource.screenshots.slice(0, 4).map((src, idx) => `
      <img
        src="${escapeHtml(src)}"
        alt="${title} screenshot ${idx + 1}"
        class="card-screenshot-img"
        loading="lazy"
        tabindex="0"
        role="button"
        aria-label="View ${title} screenshot ${idx + 1} in fullscreen carousel"
        data-resource-id="${id}"
        data-shot-index="${idx}"
      />
    `).join('');
    screenshotsHtml = `<div class="card-screenshots-strip">${screenshotImgs}</div>`;
  }

  // Card Icon
  const iconHtml = resource.iconUrl
    ? `<img src="${escapeHtml(resource.iconUrl)}" alt="${title}" class="app-icon" />`
    : `<div class="app-icon">${getIconSvg()}</div>`;

  // Live App Rating or Vintage Heritage Badge
  let badgeHtml = '';
  if (resource.metrics) {
    badgeHtml = `<span class="app-rating-pill">${escapeHtml(resource.metrics)}</span>`;
  } else if (resource.yearEstablished) {
    badgeHtml = `<span class="app-rating-pill vintage-pill">Since ${escapeHtml(resource.yearEstablished)}</span>`;
  }

  return `
    <article class="app-card">
      <div>
        <div class="card-top">
          ${iconHtml}
          <div class="card-meta">
            <div class="card-title-row">
              <h3 class="app-title">${title}</h3>
              ${badgeHtml}
            </div>
            <div class="app-developer">${developer}</div>
          </div>
        </div>

        <p class="app-description">${escapeHtml(resource.subtitle || resource.description)}</p>
      </div>

      ${screenshotsHtml}

      <div class="card-actions">
        ${actionButtonsHtml}
      </div>
    </article>
  `;
}

// Render Catalog-Driven Developer APIs Section
function renderDeveloperCorner(traditionFiltered) {
  const container = document.getElementById('developer-corner-container');
  const devChip = document.querySelector(`.category-chip[data-category="${DEVHUB_SECTION_ID}"]`);
  if (!container) return;
  if (!DEVHUB) {
    container.innerHTML = '';
    return;
  }

  const devApis = (traditionFiltered || [])
    .filter(item => (item.categories && item.categories.includes(DEVHUB.id)) || (item.platforms && item.platforms.includes('api')))
    .sort((a, b) => (a.yearEstablished || 9999) - (b.yearEstablished || 9999));

  if (devChip) {
    devChip.style.display = devApis.length > 0 ? 'inline-flex' : 'none';
  }

  if (devApis.length === 0) {
    container.innerHTML = '';
    return;
  }

  let currentApi = devApis.find(api => api.id === activeApiId);
  if (!currentApi) {
    currentApi = devApis[0];
    activeApiId = currentApi.id;
  }

  const snippets = API_SNIPPETS[currentApi.id] || null;
  const authorLine = currentApi.yearEstablished
    ? `${currentApi.developer} (${currentApi.yearEstablished})`
    : currentApi.developer;

  // API Selector Pills
  const apiPillsHtml = devApis.map(api => {
    const isActive = api.id === activeApiId ? 'active' : '';
    return `<button class="api-pill-btn ${isActive}" data-api="${escapeHtml(api.id)}">${escapeHtml(api.title)}</button>`;
  }).join('');

  const linksHtml = [
    currentApi.links && currentApi.links.docs ? `<a href="${escapeHtml(currentApi.links.docs)}" target="_blank" rel="noopener noreferrer" class="action-btn">API Docs</a>` : '',
    currentApi.links && currentApi.links.web ? `<a href="${escapeHtml(currentApi.links.web)}" target="_blank" rel="noopener noreferrer" class="action-btn">Open Web</a>` : '',
    currentApi.links && currentApi.links.github ? `<a href="${escapeHtml(currentApi.links.github)}" target="_blank" rel="noopener noreferrer" class="action-btn">GitHub Repo</a>` : ''
  ].filter(Boolean).join('');

  const featuresHtml = !snippets && currentApi.features && currentApi.features.length > 0
    ? `<ul class="dev-features">${currentApi.features.map(f => `<li>${escapeHtml(f)}</li>`).join('')}</ul>`
    : '';

  const codeBoxHtml = snippets ? `
        <div class="code-box">
          <div class="code-header">
            <div class="code-tabs">
              <button class="code-tab ${activeCodeLang === 'curl' ? 'active' : ''}" data-lang="curl">cURL</button>
              <button class="code-tab ${activeCodeLang === 'js' ? 'active' : ''}" data-lang="js">JavaScript</button>
              <button class="code-tab ${activeCodeLang === 'python' ? 'active' : ''}" data-lang="python">Python</button>
            </div>
            <button class="copy-btn" id="copy-code-btn">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
              <span>Copy</span>
            </button>
          </div>
          <pre class="code-content"><code id="code-snippet-box">${escapeHtml(snippets[activeCodeLang] || snippets.curl)}</code></pre>
        </div>` : '';

  container.innerHTML = `
    <section id="${DEVHUB_SECTION_ID}" class="developer-corner">
      <div class="dev-header">
        <h2>${categoryIconHtml(DEVHUB, 'section')} ${escapeHtml(DEVHUB.name)}</h2>
        <p>Open APIs and liturgical data endpoints across the Orthodox world.</p>
      </div>

      <div class="dev-api-selector-bar">
        ${apiPillsHtml}
      </div>

      <div class="dev-grid ${snippets ? '' : 'no-snippets'}">
        <div class="dev-info-card">
          <h3 class="dev-info-title">${escapeHtml(currentApi.title)}</h3>
          <div class="dev-info-author">Maintained by: ${escapeHtml(authorLine)}</div>
          <p class="dev-info-desc">${escapeHtml(currentApi.description)}</p>
          ${featuresHtml}
          <div class="dev-info-links">
            ${linksHtml}
          </div>
        </div>
        ${codeBoxHtml}
      </div>
    </section>
  `;

  // Handle API selector buttons
  container.querySelectorAll('.api-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeApiId = btn.getAttribute('data-api');
      renderDeveloperCorner(traditionFiltered);
    });
  });

  // Handle Code snippet tab switching
  container.querySelectorAll('.code-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activeCodeLang = tab.getAttribute('data-lang');
      renderDeveloperCorner(traditionFiltered);
    });
  });

  // Copy button with safe fallback and debounced label reset
  const copyBtn = container.querySelector('#copy-code-btn');
  const codeBox = container.querySelector('#code-snippet-box');
  if (copyBtn && codeBox) {
    let copyResetTimer = null;
    const flashLabel = (text) => {
      const label = copyBtn.querySelector('span');
      if (!label) return;
      label.textContent = text;
      clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => { label.textContent = 'Copy'; }, 2000);
    };

    copyBtn.addEventListener('click', async () => {
      const text = codeBox.textContent || '';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        flashLabel('Copied!');
      } catch (err) {
        console.error('[OrthodoxApps] Failed to copy snippet:', err);
        flashLabel('Copy failed');
      }
    });
  }
}

// Render Main Catalog Feeds
function renderCatalog() {
  const container = document.getElementById('catalog-container');
  if (!container) return;

  const traditionFiltered = allResources.filter(item => matchesTradition(item, activeTradition));
  const sortedItems = sortResourcesForDevice(traditionFiltered, clientOS);

  let html = '';

  CATEGORIES.forEach(category => {
    const categoryItems = sortedItems.filter(item => item.categories && item.categories.includes(category.id));

    if (categoryItems.length > 0) {
      const cardsHtml = categoryItems.map(renderCard).join('');
      html += `
        <section id="category-${category.id}" class="category-section">
          <div class="category-header">
            <div class="category-title-group">
              <span class="category-icon">${categoryIconHtml(category, 'section')}</span>
              <h2 class="category-title">${escapeHtml(category.name)}</h2>
              <span class="category-count">${categoryItems.length}</span>
            </div>
          </div>
          <div class="app-grid">
            ${cardsHtml}
          </div>
        </section>
      `;
    }
  });

  if (html.trim() === '') {
    html = `
      <div style="text-align: center; padding: 4rem 1rem; color: var(--text-secondary);">
        <p style="font-size: 1.1rem; margin-bottom: 0.5rem;">No apps found for this specific tradition filter.</p>
        <button data-reset-tradition class="action-btn" style="margin-top: 1rem;">View All Traditions</button>
      </div>
    `;
  }

  container.innerHTML = html;
  renderDeveloperCorner(traditionFiltered);

  // Update Category Bar Chips visibility based on active tradition results
  CATEGORIES.forEach(category => {
    const chip = document.querySelector(`.category-chip[data-category="category-${category.id}"]`);
    const section = document.getElementById(`category-${category.id}`);
    if (chip) {
      chip.style.display = section ? 'inline-flex' : 'none';
    }
  });

  syncActiveCategoryOnScroll();
}

// Set active tradition using clean query parameters (no #)
function setTradition(tradition, { push = true } = {}) {
  const nextTradition = TRADITION_LABELS[tradition] ? tradition : 'all';
  activeTradition = nextTradition;
  document.querySelectorAll('.tradition-chip').forEach(chip => {
    if (chip.getAttribute('data-tradition') === nextTradition) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });

  // Update URL without hash
  if (push) {
    const url = new URL(window.location.href);
    if (nextTradition === 'all') {
      url.searchParams.delete('tradition');
    } else {
      url.searchParams.set('tradition', nextTradition);
    }
    const nextUrl = url.pathname + url.search;
    if (nextUrl !== window.location.pathname + window.location.search) {
      window.history.pushState({ tradition: nextTradition }, '', nextUrl);
    }
  }

  renderCatalog();
}

// Setup Tradition Filter Bar
function setupTraditionBar() {
  const container = document.querySelector('.tradition-container');
  if (!container) return;
  container.addEventListener('click', (e) => {
    const chip = e.target.closest('.tradition-chip');
    if (chip) {
      setTradition(chip.getAttribute('data-tradition'));
    }
  });
}

// Read Query Parameter on load
function handleInitialQuery() {
  const params = new URLSearchParams(window.location.search);
  const traditionParam = params.get('tradition');
  if (traditionParam && TRADITION_LABELS[traditionParam]) {
    activeTradition = traditionParam;
  }
}

// ==========================================================================
// Fullscreen Screenshot Lightbox Carousel Controller
// ==========================================================================

let currentLightboxResource = null;
let currentLightboxIndex = 0;
let lightboxTriggerEl = null;
let touchStartX = 0;
let touchStartY = 0;

function openLightbox(resourceId, initialIndex = 0) {
  const resource = allResources.find(r => r.id === resourceId);
  if (!resource || !resource.screenshots || resource.screenshots.length === 0) return;

  lightboxTriggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  currentLightboxResource = resource;
  currentLightboxIndex = Math.max(0, Math.min(initialIndex, resource.screenshots.length - 1));

  document.body.classList.add('lightbox-open');
  const modal = document.getElementById('lightbox-modal');
  if (!modal) return;

  renderLightboxShell(modal, resource);
  updateLightboxSlide();
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  modal.focus();
}

function closeLightbox() {
  const modal = document.getElementById('lightbox-modal');
  if (!modal) return;

  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lightbox-open');
  currentLightboxResource = null;

  if (lightboxTriggerEl && lightboxTriggerEl.isConnected) {
    lightboxTriggerEl.focus();
  }
  lightboxTriggerEl = null;
}

function nextLightboxSlide() {
  if (!currentLightboxResource || !currentLightboxResource.screenshots) return;
  const count = currentLightboxResource.screenshots.length;
  currentLightboxIndex = (currentLightboxIndex + 1) % count;
  updateLightboxSlide();
}

function prevLightboxSlide() {
  if (!currentLightboxResource || !currentLightboxResource.screenshots) return;
  const count = currentLightboxResource.screenshots.length;
  currentLightboxIndex = (currentLightboxIndex - 1 + count) % count;
  updateLightboxSlide();
}

function goToLightboxSlide(index) {
  if (!currentLightboxResource || !currentLightboxResource.screenshots) return;
  const count = currentLightboxResource.screenshots.length;
  if (index >= 0 && index < count) {
    currentLightboxIndex = index;
    updateLightboxSlide();
  }
}

function renderLightboxShell(modal, resource) {
  const title = escapeHtml(resource.title);
  const developer = escapeHtml(resource.developer);
  const screenshots = resource.screenshots;
  const total = screenshots.length;

  const iconHtml = resource.iconUrl
    ? `<img src="${escapeHtml(resource.iconUrl)}" alt="${title}" class="lightbox-app-icon" />`
    : `<div class="lightbox-app-icon">${getIconSvg()}</div>`;

  const dotsHtml = screenshots.map((_, idx) => `
    <button
      class="lightbox-dot"
      data-slide-index="${idx}"
      aria-label="Jump to screenshot ${idx + 1} of ${total}"
    ></button>
  `).join('');

  modal.innerHTML = `
    <div class="lightbox-header">
      <div class="lightbox-app-info">
        ${iconHtml}
        <div class="lightbox-app-text">
          <div class="lightbox-app-title">${title}</div>
          <div class="lightbox-app-subtitle">${developer}</div>
        </div>
      </div>
      <div class="lightbox-header-actions">
        <div class="lightbox-counter" id="lightbox-counter"></div>
        <button class="lightbox-close-btn" data-lightbox-action="close" aria-label="Close screenshot preview (Esc)">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>

    <div class="lightbox-stage" data-lightbox-backdrop>
      ${total > 1 ? `
        <button class="lightbox-nav-btn lightbox-nav-prev" data-lightbox-action="prev" aria-label="Previous screenshot (Left Arrow)">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      ` : ''}

      <div class="lightbox-viewport" id="lightbox-viewport">
        <img
          src=""
          alt=""
          class="lightbox-img"
          id="lightbox-current-image"
        />
      </div>

      ${total > 1 ? `
        <button class="lightbox-nav-btn lightbox-nav-next" data-lightbox-action="next" aria-label="Next screenshot (Right Arrow)">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
      ` : ''}
    </div>

    <div class="lightbox-bottom">
      ${total > 1 ? `<div class="lightbox-dots">${dotsHtml}</div>` : ''}
      <div class="lightbox-hints">
        <span class="lightbox-hint-item"><span class="lightbox-kbd">←</span> <span class="lightbox-kbd">→</span> Navigate</span>
        <span class="lightbox-hint-item"><span class="lightbox-kbd">Esc</span> Close</span>
        <span class="lightbox-hint-item">Swipe on mobile</span>
      </div>
    </div>
  `;
}

function updateLightboxSlide() {
  const modal = document.getElementById('lightbox-modal');
  if (!modal || !currentLightboxResource) return;

  const screenshots = currentLightboxResource.screenshots;
  const total = screenshots.length;
  const img = modal.querySelector('#lightbox-current-image');
  const counter = modal.querySelector('#lightbox-counter');

  if (img) {
    img.src = screenshots[currentLightboxIndex];
    img.alt = `${currentLightboxResource.title} screenshot ${currentLightboxIndex + 1}`;
  }
  if (counter) {
    counter.textContent = `${currentLightboxIndex + 1} / ${total}`;
  }

  modal.querySelectorAll('.lightbox-dot').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === currentLightboxIndex);
  });
}

function setupLightboxEvents() {
  const modal = document.getElementById('lightbox-modal');
  if (!modal) return;

  modal.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-lightbox-action]');
    if (actionBtn) {
      const action = actionBtn.getAttribute('data-lightbox-action');
      if (action === 'close') closeLightbox();
      else if (action === 'next') nextLightboxSlide();
      else if (action === 'prev') prevLightboxSlide();
      return;
    }

    const dot = e.target.closest('.lightbox-dot[data-slide-index]');
    if (dot) {
      goToLightboxSlide(Number(dot.getAttribute('data-slide-index')));
      return;
    }

    if (e.target.hasAttribute('data-lightbox-backdrop')) {
      closeLightbox();
    }
  });

  modal.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  modal.addEventListener('touchend', (e) => {
    if (!currentLightboxResource || !e.changedTouches || e.changedTouches.length === 0) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX;
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) nextLightboxSlide();
      else prevLightboxSlide();
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('active')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeLightbox();
    } else if (e.key === 'ArrowRight' || (e.key === ' ' && e.target === modal)) {
      e.preventDefault();
      nextLightboxSlide();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevLightboxSlide();
    }
  });
}

// ==========================================================================
// Category Navigation & Scroll-Spy
// ==========================================================================

function scrollToCategory(sectionId) {
  const targetEl = document.getElementById(sectionId);
  if (!targetEl) return;

  targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  updateActiveCategoryChip(sectionId);
}

function updateActiveCategoryChip(sectionId) {
  const container = document.getElementById('category-container');
  let activeChip = null;

  document.querySelectorAll('.category-chip').forEach(chip => {
    if (chip.getAttribute('data-category') === sectionId) {
      chip.classList.add('active');
      activeChip = chip;
    } else {
      chip.classList.remove('active');
    }
  });

  // Smooth scroll active chip into view horizontally inside the category strip
  if (activeChip && container) {
    const chipLeft = activeChip.offsetLeft;
    const chipWidth = activeChip.offsetWidth;
    const containerWidth = container.offsetWidth;
    const targetScroll = chipLeft - (containerWidth / 2) + (chipWidth / 2);
    container.scrollTo({ left: targetScroll, behavior: 'smooth' });
  }
}

function syncActiveCategoryOnScroll() {
  const visibleSections = SECTION_IDS
    .map(id => document.getElementById(id))
    .filter(Boolean);

  if (visibleSections.length === 0) return;

  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (atBottom) {
    updateActiveCategoryChip(visibleSections[visibleSections.length - 1].id);
    return;
  }

  const chrome = document.getElementById('sticky-chrome');
  const offset = (chrome ? chrome.offsetHeight : 150) + 24;
  const scrollPos = window.scrollY + offset;

  let currentSectionId = visibleSections[0].id;
  for (const el of visibleSections) {
    if (el.offsetTop <= scrollPos) {
      currentSectionId = el.id;
    }
  }
  updateActiveCategoryChip(currentSectionId);
}

function setupScrollSpy() {
  let scrollTimeout = null;
  window.addEventListener('scroll', () => {
    if (scrollTimeout) return;
    scrollTimeout = setTimeout(() => {
      scrollTimeout = null;
      syncActiveCategoryOnScroll();
    }, 80);
  }, { passive: true });
}

function setupDelegatedEvents() {
  const brandLink = document.getElementById('brand-home-link');
  if (brandLink) {
    brandLink.addEventListener('click', (e) => {
      e.preventDefault();
      setTradition('all');
    });
  }

  const categoryContainer = document.getElementById('category-container');
  if (categoryContainer) {
    categoryContainer.addEventListener('click', (e) => {
      const chip = e.target.closest('.category-chip[data-category]');
      if (chip) {
        scrollToCategory(chip.getAttribute('data-category'));
      }
    });
  }

  document.querySelectorAll('[data-scroll-to]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToCategory(link.getAttribute('data-scroll-to'));
    });
  });

  const catalogContainer = document.getElementById('catalog-container');
  if (catalogContainer) {
    catalogContainer.addEventListener('click', (e) => {
      const shot = e.target.closest('.card-screenshot-img[data-resource-id]');
      if (shot) {
        openLightbox(shot.getAttribute('data-resource-id'), Number(shot.getAttribute('data-shot-index')));
        return;
      }
      if (e.target.closest('[data-reset-tradition]')) {
        setTradition('all');
      }
    });

    catalogContainer.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const shot = e.target.closest('.card-screenshot-img[data-resource-id]');
      if (shot) {
        e.preventDefault();
        openLightbox(shot.getAttribute('data-resource-id'), Number(shot.getAttribute('data-shot-index')));
      }
    });
  }
}

// App Initialization
async function initApp() {
  clientOS = detectOS();
  setupDelegatedEvents();
  setupLightboxEvents();

  try {
    const [res, metaRes] = await Promise.all([fetch('data/resources.json'), fetch('data/meta.json')]);
    if (!res.ok) throw new Error(`Failed to load resources.json (HTTP ${res.status})`);
    if (!metaRes.ok) throw new Error(`Failed to load meta.json (HTTP ${metaRes.status})`);

    const meta = await metaRes.json();
    allResources = await res.json();
    initCategories(meta.categories);
    renderTraditionChips(meta);
    renderCategoryChips();
    handleInitialQuery();
    setupTraditionBar();
    setupScrollSpy();
    setTradition(activeTradition, { push: false });

    window.addEventListener('popstate', () => {
      const params = new URLSearchParams(window.location.search);
      const next = params.get('tradition') || 'all';
      setTradition(next, { push: false });
    });
  } catch (err) {
    console.error('[OrthodoxApps] Failed to load catalog:', err);
    document.getElementById('catalog-container').innerHTML = `
      <div style="text-align: center; padding: 4rem 1rem; color: #EF4444;">
        Failed to load applications catalog. Please refresh the page.
      </div>
    `;
  }
}

document.addEventListener('DOMContentLoaded', initApp);
