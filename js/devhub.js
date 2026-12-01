/**
 * OrthodoxApps — Developer Corner & API Code Sandbox
 */

import { DEVHUB_SECTION_ID, getDevhub } from './state.js?v=dd95d20a25';
import { categoryIconHtml, escapeHtml } from './util.js?v=dd95d20a25';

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

let activeApiId = null;
let activeCodeLang = 'curl';

// Render Catalog-Driven Developer APIs Section
export function renderDeveloperCorner(traditionFiltered) {
  const container = document.getElementById('developer-corner-container');
  const devChip = document.querySelector(`.category-chip[data-category="${DEVHUB_SECTION_ID}"]`);
  const devhub = getDevhub();
  if (!container) return;
  if (!devhub) {
    container.innerHTML = '';
    return;
  }

  const devApis = (traditionFiltered || [])
    .filter(item => (item.categories && item.categories.includes(devhub.id)) || (item.platforms && item.platforms.includes('api')))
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
        <h2>${categoryIconHtml(devhub, 'section')} ${escapeHtml(devhub.name)}</h2>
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
