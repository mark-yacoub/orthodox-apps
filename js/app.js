/**
 * OrthodoxApps — Client Application Bootstrap
 * Handles data fetching, OS auto-detection, smart sorting, tradition filtering without hashes,
 * card rendering with aspect-ratio screenshots, and per-API developer sandbox.
 */

// Category Definitions
const CATEGORIES = [
  { id: 'liturgy', name: 'Liturgy & Daily Prayers', icon: '📖' },
  { id: 'scripture', name: 'Holy Scripture', icon: '✝️' },
  { id: 'patristics', name: 'Patristics & Church History', icon: '📜' },
  { id: 'sermons', name: 'Sermons & Podcasts', icon: '🎙️' },
  { id: 'apologetics', name: 'Apologetics', icon: '🛡️' },
  { id: 'hymns', name: 'Hymns, Chants & Psalmody', icon: '🎵' },
  { id: 'calendar', name: 'Parish, Calendar & Fasting', icon: '📅' },
  { id: 'language', name: 'Language & Dictionaries', icon: '🔤' },
  { id: 'games', name: 'Games & Quizzes', icon: '🎲' }
];

// Filled from data/traditions.json (generated from the [tradition] table of each apps/<tradition>.toml).
const TRADITION_LABELS = { all: 'All Traditions' };
const FAMILY_IDS = [];            // e.g. ['oriental', 'eastern']
const TRADITION_FAMILY = {};      // e.g. { coptic: 'oriental', greek: 'eastern' }

// Verified Developer API Data & Live Executable Code Snippets
const DEVELOPER_APIS = {
  'coptic-dictionary': {
    title: 'Coptic Dictionary Online REST API',
    author: 'Coptic Scriptorium / KELLIA (2015)',
    desc: 'Academic lexicon database of 8,000+ linked Coptic headwords across Bohairic, Sahidic, and other dialects with machine-readable REST API access.',
    docsUrl: 'https://coptic-dictionary.org/',
    githubUrl: 'https://github.com/KELLIA/dictionary',
    snippets: {
      curl: `# Query Coptic Dictionary for headword 'ⲛⲟⲩⲧⲉ' (God)\ncurl -X GET "https://coptic-dictionary.org/results.cgi?quick_search=%E2%B2%9B%E2%B2%8F%E2%B2%A9%E2%B2%A5%E2%B2%85"`,
      js: `// Query Coptic Dictionary in JavaScript\nconst word = encodeURIComponent('ⲛⲟⲩⲧⲉ');\nconst response = await fetch(\`https://coptic-dictionary.org/results.cgi?quick_search=\${word}\`);\nconst html = await response.text();\nconsole.log('Result received, length:', html.length);`,
      python: `# Search Coptic Dictionary in Python\nimport urllib.request, urllib.parse\n\nparams = urllib.parse.urlencode({"quick_search": "ⲛⲟⲩⲧⲉ"})\nurl = f"https://coptic-dictionary.org/results.cgi?{params}"\nwith urllib.request.urlopen(url) as resp:\n    print("Response status:", resp.status)`
    }
  },
  'beta-masaheft': {
    title: 'Beta maṣāḥəft DTS API',
    author: 'University of Hamburg (2016)',
    desc: 'Distributed Text Services (DTS) compliant API providing navigation, metadata, and TEI XML document retrieval for Classical Ethiopic (Ge\'ez) manuscripts.',
    docsUrl: 'https://betamasaheft.eu/api/dts',
    githubUrl: 'https://github.com/BetaMasaheft',
    snippets: {
      curl: `# Query Beta Masaheft DTS root collections\ncurl -X GET "https://betamasaheft.eu/api/dts/collections" \\\n  -H "Accept: application/ld+json"`,
      js: `// Fetch Ge'ez manuscript collections\nconst response = await fetch('https://betamasaheft.eu/api/dts/collections', {\n  headers: { 'Accept': 'application/ld+json' }\n});\nconst collections = await response.json();\nconsole.log(collections);`,
      python: `# Query Ethiopic manuscripts DTS API in Python\nimport urllib.request, json\n\nurl = "https://betamasaheft.eu/api/dts/collections"\nreq = urllib.request.Request(url, headers={"Accept": "application/ld+json"})\nwith urllib.request.urlopen(req) as resp:\n    data = json.loads(resp.read().decode())\n    print("Collections:", data.get("title"))`
    }
  },
  'orthocal-info': {
    title: 'Orthocal.info Calendar API',
    author: 'Brian Glass (2018, Open Source)',
    desc: 'RESTful API for Eastern Orthodox daily scripture lectionary, fasting levels, and saint commemorations for Slavic and Greek traditions across Old/New calendars.',
    docsUrl: 'https://orthocal.info/api',
    githubUrl: 'https://github.com/brianglass/orthocal-python',
    snippets: {
      curl: `# Query daily lectionary and fasting rules for today\ncurl -X GET "https://orthocal.info/api/gregorian/today/" \\\n  -H "Accept: application/json"`,
      js: `// Fetch today's readings and fasting status\nconst response = await fetch('https://orthocal.info/api/gregorian/today/');\nconst calendarDay = await response.json();\nconsole.log(calendarDay.summary_title, calendarDay.fast_level_desc);`,
      python: `# Fetch Orthodox calendar and readings in Python\nimport urllib.request, json\n\nurl = "https://orthocal.info/api/gregorian/today/"\nwith urllib.request.urlopen(url) as resp:\n    data = json.loads(resp.read().decode())\n    print("Title:", data.get("summary_title"))\n    print("Fast:", data.get("fast_level_desc"))`
    }
  },
  'toutbabahator': {
    title: 'ToutBabaHator Feeds',
    author: 'ToutBabaHator Team (2018)',
    desc: 'Public JSON endpoints delivering daily Coptic liturgical readings (Pauline, Catholic, Praxis, Gospel) and Synaxarium commemorations.',
    docsUrl: 'https://toutbabahator.com/',
    snippets: {
      curl: `# Fetch today's Katameros readings JSON feed\ncurl -X GET "https://toutbabahator.com/toutbabahator.php?choice=readings" \\\n  -H "Accept: application/json"`,
      js: `// Fetch ToutBabaHator readings feed in JavaScript\nconst response = await fetch('https://toutbabahator.com/toutbabahator.php?choice=readings');\nconst readings = await response.json();\nconsole.log(readings);`,
      python: `# Fetch ToutBabaHator Synaxarium in Python\nimport urllib.request, json\n\nurl = "https://toutbabahator.com/toutbabahator.php?choice=synaxar"\nwith urllib.request.urlopen(url) as resp:\n    data = json.loads(resp.read().decode())\n    print(f"Loaded {len(data)} commemorations")`
    }
  },
  'katameros-api': {
    title: 'Katameros.app API',
    author: 'Pierre Said (2020, .NET Core)',
    desc: 'Automated Coptic Katameros service providing multilingual readings (English, French, Arabic, Italian) indexed to Gregorian or Coptic calendar dates.',
    githubUrl: 'https://github.com/pierresaid/katameros-api',
    snippets: {
      curl: `# Fetch English Katameros readings for a specific date\ncurl -X GET "https://api.katameros.app/readings/gregorian/04-09-2026?languageId=2" \\\n  -H "Accept: application/json"`,
      js: `// Fetch Katameros readings in JavaScript\nconst response = await fetch('https://api.katameros.app/readings/gregorian/04-09-2026?languageId=2');\nconst readings = await response.json();\nconsole.log(readings);`,
      python: `# Fetch Katameros readings in Python\nimport urllib.request, json\n\nurl = "https://api.katameros.app/readings/gregorian/04-09-2026?languageId=2"\nwith urllib.request.urlopen(url) as resp:\n    print(json.loads(resp.read().decode()))`
    }
  },
  'coptic-io': {
    title: 'coptic.io Liturgical API',
    author: 'Abanob Mikaeel (2023, Open Source)',
    desc: 'Modern TypeScript liturgical engine providing calendar math, Coptic Easter computus, and REST/GraphQL endpoints for daily Katameros readings and Synaxarium.',
    docsUrl: 'https://coptic.io/docs',
    githubUrl: 'https://github.com/abanobmikaeel/coptic.io',
    snippets: {
      curl: `# Fetch today's Coptic readings with full verse text\ncurl -X GET "https://api.coptic.io/api/readings/today?detailed=true" \\\n  -H "Accept: application/json"`,
      js: `// Fetch today's Coptic readings in JavaScript\nconst response = await fetch('https://api.coptic.io/api/readings/today?detailed=true');\nconst data = await response.json();\nconsole.log(data);`,
      python: `# Fetch Coptic calendar info in Python\nimport urllib.request, json\n\nurl = "https://api.coptic.io/api/calendar/today"\nreq = urllib.request.Request(url, headers={"Accept": "application/json"})\nwith urllib.request.urlopen(req) as resp:\n    print(json.loads(resp.read().decode()))`
    }
  },
  'sedra-srophe': {
    title: 'SEDRA / Srophé Syriac API',
    author: 'Beth Mardutho / Srophé Project (1988/2016)',
    desc: 'Machine-readable Syriac electronic database and RESTful OpenAPI endpoints for lexical search, morphological parsing, and root analysis.',
    docsUrl: 'https://sedra.bethmardutho.org/about/openapi',
    githubUrl: 'https://github.com/srophe',
    snippets: {
      curl: `# Query SEDRA API for Syriac root 'ܐܠܗ' (God)\ncurl -X GET "https://sedra.bethmardutho.org/api/root/%DC%90%DC%9F%DC%97" \\\n  -H "Accept: application/json"`,
      js: `// Query SEDRA Syriac database in JavaScript\nconst response = await fetch('https://sedra.bethmardutho.org/api/word/ܐܠܗܐ', {\n  headers: { 'Accept': 'application/json' }\n});\nconst lexData = await response.json();\nconsole.log(lexData);`,
      python: `# Query SEDRA Syriac API in Python\nimport urllib.request, json\n\nurl = "https://sedra.bethmardutho.org/api/root/%DC%90%DC%9F%DC%97"\nreq = urllib.request.Request(url, headers={"Accept": "application/json"})\nwith urllib.request.urlopen(req) as resp:\n    print(json.loads(resp.read().decode()))`
    }
  }
};

let allResources = [];
let activeTradition = 'all';
let activeApiId = 'coptic-dictionary';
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

// Render the family + tradition chips from data/traditions.json
function renderTraditionChips(meta) {
  const container = document.querySelector('.tradition-container');
  const chip = (id, label, dotStyle) => `
      <button class="tradition-chip" data-tradition="${id}">
        <span class="tradition-dot" style="${dotStyle}"></span>
        ${label}
      </button>`;
  let html = chip('all', 'All Traditions', 'background: var(--accent-gold, #D4AF37);').replace('tradition-dot"', 'tradition-dot dot-all"');
  meta.families.forEach(f => {
    FAMILY_IDS.push(f.id);
    TRADITION_LABELS[f.id] = f.name;
    html += chip(f.id, f.name, `background: var(--${f.id}-color);`);
  });
  meta.traditions.forEach(t => {
    TRADITION_FAMILY[t.id] = t.family;
    TRADITION_LABELS[t.id] = t.name;
    html += chip(t.id, escapeHtml(t.name), `background: ${t.color};`);
  });
  container.innerHTML = html;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Render fallback icon SVG
function getIconSvg() {
  return `
    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
      <path d="M11 2v6H5v4h6v10h2V12h6V8h-6V2h-2z" />
    </svg>
  `;
}

// Render App Card
function renderCard(resource) {
  // Action buttons (all with uniform styling)
  let actionButtonsHtml = '';
  if (resource.links.ios) {
    actionButtonsHtml += `
      <a href="${resource.links.ios}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.64-.78 1.08-1.86.96-2.95-1 .04-2.14.67-2.81 1.45-.58.67-1.1 1.76-.96 2.82 1.12.09 2.18-.56 2.81-1.32z"/></svg>
        App Store
      </a>
    `;
  }
  if (resource.links.android) {
    actionButtonsHtml += `
      <a href="${resource.links.android}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M3 20.5v-17c0-.83.67-1.5 1.5-1.5.38 0 .73.14 1 .38l12.75 8.5c.67.44.75 1.39.2 1.93l-13.95 9.3c-.27.18-.62.29-1 .29-.83 0-1.5-.67-1.5-1.5z"/></svg>
        Google Play
      </a>
    `;
  }
  if (resource.links.web) {
    actionButtonsHtml += `
      <a href="${resource.links.web}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
        Open Web
      </a>
    `;
  }
  if (resource.links.github) {
    actionButtonsHtml += `
      <a href="${resource.links.github}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.1-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"/></svg>
        GitHub Repo
      </a>
    `;
  }
  if (resource.links.docs) {
    actionButtonsHtml += `
      <a href="${resource.links.docs}" target="_blank" rel="noopener noreferrer" class="action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
        API Docs
      </a>
    `;
  }

  // Screenshot strip with clickable lightbox carousel trigger
  let screenshotsHtml = '';
  if (resource.screenshots && resource.screenshots.length > 0) {
    const screenshotImgs = resource.screenshots.slice(0, 4).map((src, idx) => `
      <img
        src="${src}"
        alt="${resource.title} screenshot ${idx + 1}"
        class="card-screenshot-img"
        loading="lazy"
        tabindex="0"
        role="button"
        aria-label="View ${resource.title} screenshot ${idx + 1} in fullscreen carousel"
        onclick="openLightbox('${resource.id}', ${idx})"
        onkeydown="if(event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openLightbox('${resource.id}', ${idx}); }"
      />
    `).join('');
    screenshotsHtml = `<div class="card-screenshots-strip">${screenshotImgs}</div>`;
  }

  // Card Icon
  const iconHtml = resource.iconUrl
    ? `<img src="${resource.iconUrl}" alt="${resource.title}" class="app-icon" />`
    : `<div class="app-icon">${getIconSvg()}</div>`;

  // Live App Rating or Vintage Heritage Badge
  let badgeHtml = '';
  if (resource.metrics) {
    badgeHtml = `<span class="app-rating-pill">${resource.metrics}</span>`;
  } else if (resource.yearEstablished) {
    badgeHtml = `<span class="app-rating-pill vintage-pill">Since ${resource.yearEstablished}</span>`;
  }

  return `
    <article class="app-card">
      <div>
        <div class="card-top">
          ${iconHtml}
          <div class="card-meta">
            <div class="card-title-row">
              <h3 class="app-title">${resource.title}</h3>
              ${badgeHtml}
            </div>
            <div class="app-developer">${resource.developer}</div>
          </div>
        </div>

        <p class="app-description">${resource.description}</p>
      </div>

      ${screenshotsHtml}

      <div class="card-actions">
        ${actionButtonsHtml}
      </div>
    </article>
  `;
}

// Render Interactive Per-API Developer Sandbox
function renderDeveloperCorner() {
  const container = document.getElementById('developer-corner-container');
  if (!container) return;

  const currentApi = DEVELOPER_APIS[activeApiId] || DEVELOPER_APIS['coptic-io'];

  // API Selector Pills
  const apiPillsHtml = Object.keys(DEVELOPER_APIS).map(id => {
    const api = DEVELOPER_APIS[id];
    const isActive = id === activeApiId ? 'active' : '';
    return `<button class="api-pill-btn ${isActive}" data-api="${id}">${api.title}</button>`;
  }).join('');

  container.innerHTML = `
    <section id="developer-hub" class="developer-corner">
      <div class="dev-header">
        <h2>⚡ Orthodox Developer Hub & API Sandbox</h2>
        <p>Select an API below to view live documentation, endpoints, and verified working code examples.</p>
      </div>

      <div class="dev-api-selector-bar">
        ${apiPillsHtml}
      </div>

      <div class="dev-grid">
        <div class="dev-info-card">
          <h3 class="dev-info-title">${currentApi.title}</h3>
          <div class="dev-info-author">Maintained by: ${currentApi.author}</div>
          <p class="dev-info-desc">${currentApi.desc}</p>
          <div class="dev-info-links">
            ${currentApi.docsUrl ? `<a href="${currentApi.docsUrl}" target="_blank" rel="noopener noreferrer" class="action-btn">View Documentation</a>` : ''}
            ${currentApi.githubUrl ? `<a href="${currentApi.githubUrl}" target="_blank" rel="noopener noreferrer" class="action-btn">GitHub Repository</a>` : ''}
          </div>
        </div>

        <div class="code-box">
          <div class="code-header">
            <div class="code-tabs">
              <button class="code-tab ${activeCodeLang === 'curl' ? 'active' : ''}" data-lang="curl">cURL</button>
              <button class="code-tab ${activeCodeLang === 'js' ? 'active' : ''}" data-lang="js">JavaScript</button>
              <button class="code-tab ${activeCodeLang === 'python' ? 'active' : ''}" data-lang="python">Python</button>
            </div>
            <button class="copy-btn" id="copy-code-btn">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
              <span>Copy</span>
            </button>
          </div>
          <pre class="code-content"><code id="code-snippet-box">${currentApi.snippets[activeCodeLang] || currentApi.snippets.curl}</code></pre>
        </div>
      </div>
    </section>
  `;

  // Handle API selector buttons
  container.querySelectorAll('.api-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeApiId = btn.getAttribute('data-api');
      renderDeveloperCorner();
    });
  });

  // Handle Code snippet tab switching
  container.querySelectorAll('.code-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activeCodeLang = tab.getAttribute('data-lang');
      renderDeveloperCorner();
    });
  });

  // Copy button
  const copyBtn = container.querySelector('#copy-code-btn');
  const codeBox = container.querySelector('#code-snippet-box');
  if (copyBtn && codeBox) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(codeBox.textContent).then(() => {
        const label = copyBtn.querySelector('span');
        label.textContent = 'Copied!';
        setTimeout(() => { label.textContent = 'Copy'; }, 2000);
      });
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
              <span class="category-icon">${category.icon}</span>
              <h2 class="category-title">${category.name}</h2>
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
        <button onclick="setTradition('all')" class="action-btn" style="margin-top: 1rem;">View All Traditions</button>
      </div>
    `;
  }

  container.innerHTML = html;
  renderDeveloperCorner();

  // Update Category Bar Chips visibility based on active tradition results
  CATEGORIES.forEach(category => {
    const chip = document.querySelector(`.category-chip[data-category="category-${category.id}"]`);
    const section = document.getElementById(`category-${category.id}`);
    if (chip) {
      chip.style.display = section ? 'inline-flex' : 'none';
    }
  });
}

// Set active tradition using clean query parameters (no #)
function setTradition(tradition) {
  activeTradition = tradition;
  document.querySelectorAll('.tradition-chip').forEach(chip => {
    if (chip.getAttribute('data-tradition') === tradition) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });

  // Update URL without hash
  const url = new URL(window.location.href);
  if (tradition === 'all') {
    url.searchParams.delete('tradition');
  } else {
    url.searchParams.set('tradition', tradition);
  }
  window.history.pushState({}, '', url.pathname + url.search);

  renderCatalog();
}
window.setTradition = setTradition;

// Setup Tradition Filter Bar
function setupTraditionBar() {
  const chips = document.querySelectorAll('.tradition-chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      const tradition = chip.getAttribute('data-tradition');
      setTradition(tradition);
    });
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
let touchStartX = 0;
let touchStartY = 0;

function openLightbox(resourceId, initialIndex = 0) {
  const resource = allResources.find(r => r.id === resourceId);
  if (!resource || !resource.screenshots || resource.screenshots.length === 0) return;

  currentLightboxResource = resource;
  currentLightboxIndex = Math.max(0, Math.min(initialIndex, resource.screenshots.length - 1));

  document.body.classList.add('lightbox-open');
  const modal = document.getElementById('lightbox-modal');
  if (!modal) return;

  renderLightboxModal();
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
}

function nextLightboxSlide() {
  if (!currentLightboxResource || !currentLightboxResource.screenshots) return;
  const count = currentLightboxResource.screenshots.length;
  currentLightboxIndex = (currentLightboxIndex + 1) % count;
  renderLightboxModal();
}

function prevLightboxSlide() {
  if (!currentLightboxResource || !currentLightboxResource.screenshots) return;
  const count = currentLightboxResource.screenshots.length;
  currentLightboxIndex = (currentLightboxIndex - 1 + count) % count;
  renderLightboxModal();
}

function goToLightboxSlide(index) {
  if (!currentLightboxResource || !currentLightboxResource.screenshots) return;
  const count = currentLightboxResource.screenshots.length;
  if (index >= 0 && index < count) {
    currentLightboxIndex = index;
    renderLightboxModal();
  }
}

function renderLightboxModal() {
  const modal = document.getElementById('lightbox-modal');
  if (!modal || !currentLightboxResource) return;

  const resource = currentLightboxResource;
  const screenshots = resource.screenshots;
  const currentImgSrc = screenshots[currentLightboxIndex];
  const total = screenshots.length;

  const iconHtml = resource.iconUrl
    ? `<img src="${resource.iconUrl}" alt="${resource.title}" class="lightbox-app-icon" />`
    : `<div class="lightbox-app-icon">${getIconSvg()}</div>`;

  const dotsHtml = screenshots.map((_, idx) => `
    <button
      class="lightbox-dot ${idx === currentLightboxIndex ? 'active' : ''}"
      onclick="goToLightboxSlide(${idx})"
      aria-label="Jump to screenshot ${idx + 1} of ${total}"
    ></button>
  `).join('');

  modal.innerHTML = `
    <div class="lightbox-header">
      <div class="lightbox-app-info">
        ${iconHtml}
        <div class="lightbox-app-text">
          <div class="lightbox-app-title">${resource.title}</div>
          <div class="lightbox-app-subtitle">${resource.developer}</div>
        </div>
      </div>
      <div class="lightbox-header-actions">
        <div class="lightbox-counter">${currentLightboxIndex + 1} / ${total}</div>
        <button class="lightbox-close-btn" onclick="closeLightbox()" aria-label="Close screenshot preview (Esc)">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>

    <div class="lightbox-stage" onclick="if(event.target === this) closeLightbox();">
      ${total > 1 ? `
        <button class="lightbox-nav-btn lightbox-nav-prev" onclick="prevLightboxSlide()" aria-label="Previous screenshot (Left Arrow)">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      ` : ''}

      <div class="lightbox-viewport" id="lightbox-viewport">
        <img
          src="${currentImgSrc}"
          alt="${resource.title} screenshot ${currentLightboxIndex + 1}"
          class="lightbox-img"
          id="lightbox-current-image"
        />
      </div>

      ${total > 1 ? `
        <button class="lightbox-nav-btn lightbox-nav-next" onclick="nextLightboxSlide()" aria-label="Next screenshot (Right Arrow)">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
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

  // Attach Touch events on viewport for mobile swipe navigation
  const viewport = modal.querySelector('#lightbox-viewport') || modal;
  viewport.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  viewport.addEventListener('touchend', (e) => {
    if (e.changedTouches && e.changedTouches.length > 0) {
      const deltaX = e.changedTouches[0].clientX - touchStartX;
      const deltaY = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX < 0) {
          nextLightboxSlide();
        } else {
          prevLightboxSlide();
        }
      }
    }
  }, { passive: true });
}

// Global Keyboard Navigation
window.addEventListener('keydown', (e) => {
  const modal = document.getElementById('lightbox-modal');
  if (!modal || !modal.classList.contains('active')) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    closeLightbox();
  } else if (e.key === 'ArrowRight' || e.key === ' ') {
    e.preventDefault();
    nextLightboxSlide();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    prevLightboxSlide();
  }
});

// Expose lightbox methods to window
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;
window.nextLightboxSlide = nextLightboxSlide;
window.prevLightboxSlide = prevLightboxSlide;
window.goToLightboxSlide = goToLightboxSlide;

// ==========================================================================
// Category Navigation & Scroll-Spy
// ==========================================================================

const SECTION_IDS = [
  'category-liturgy',
  'category-scripture',
  'category-patristics',
  'category-sermons',
  'category-apologetics',
  'category-hymns',
  'category-calendar',
  'category-language',
  'developer-hub'
];

function scrollToCategory(sectionId) {
  const targetEl = document.getElementById(sectionId);
  if (!targetEl) return;

  targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  updateActiveCategoryChip(sectionId);
}
window.scrollToCategory = scrollToCategory;

function updateActiveCategoryChip(sectionId) {
  // Sync desktop header nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === `#${sectionId}`) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Sync mobile category pills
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

  // Smooth scroll active chip into view horizontally inside the category strip on mobile
  if (activeChip && container) {
    const chipLeft = activeChip.offsetLeft;
    const chipWidth = activeChip.offsetWidth;
    const containerWidth = container.offsetWidth;
    const targetScroll = chipLeft - (containerWidth / 2) + (chipWidth / 2);
    container.scrollTo({ left: targetScroll, behavior: 'smooth' });
  }
}

function setupScrollSpy() {
  let scrollTimeout = null;
  window.addEventListener('scroll', () => {
    if (scrollTimeout) return;
    scrollTimeout = setTimeout(() => {
      scrollTimeout = null;
      let currentSectionId = null;
      const offset = window.innerWidth <= 768 ? 145 : 125;
      const scrollPos = window.scrollY + offset;

      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          currentSectionId = id;
        }
      }

      if (currentSectionId) {
        updateActiveCategoryChip(currentSectionId);
      }
    }, 80);
  }, { passive: true });
}

function setupNavLinks() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const targetId = href.substring(1);
        scrollToCategory(targetId);
      }
    });
  });
}

// App Initialization
async function initApp() {
  clientOS = detectOS();
  console.log(`[OrthodoxApps] Client OS detected: ${clientOS}`);

  try {
    const [res, tradRes] = await Promise.all([fetch('data/resources.json'), fetch('data/traditions.json')]);
    allResources = await res.json();
    renderTraditionChips(await tradRes.json());
    console.log(`[OrthodoxApps] Loaded ${allResources.length} resources`);
    handleInitialQuery();
    setupTraditionBar();
    setupScrollSpy();
    setupNavLinks();
    setTradition(activeTradition);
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
