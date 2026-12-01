/**
 * OrthodoxApps — Tradition Model, Hero Picker, Sticky Pill & Responsive Overlay
 */

import {
  getActiveTradition,
  getTraditionModel,
  setActiveTradition,
  setTraditionModel
} from './state.js?v=dd95d20a25';
import {
  HERO_CROSS_SVG,
  PANEL_CHECK_SVG,
  PANEL_CLOSE_SVG,
  TRADITION_CHECK_SVG,
  escapeHtml,
  prefersReducedMotion
} from './util.js?v=dd95d20a25';
import {
  getChromeHeight,
  updateCategoryScrollFade,
  updateStickyScrollOffset
} from './categories.js?v=dd95d20a25';

// Keep 768px in sync with `@media (max-width: 768px)` in css/style.css.
const MOBILE_MQ = window.matchMedia('(max-width: 768px)');

let isStickyPillVisible = false;
let isTraditionOverlayOpen = false;
let heroObserver = null;
let observedChromeHeight = 0;
let onTraditionChange = null;
let ui = null;

// Build single tradition metadata model from data/meta.json
export function initTraditions(meta) {
  const allItem = {
    id: 'all',
    name: 'All Traditions',
    shortName: 'All',
    color: 'var(--accent-gold, #D4AF37)',
    family: null,
    kind: 'all'
  };

  const familyItems = (meta.families || []).map(f => ({
    id: f.id,
    name: f.name,
    shortName: f.shortName || f.name,
    color: `var(--${f.id}-color, var(--accent-gold, #D4AF37))`,
    family: null,
    kind: 'family'
  }));

  const traditionItems = (meta.traditions || []).map(t => ({
    id: t.id,
    name: t.name,
    shortName: t.shortName || t.name,
    color: t.color || 'var(--accent-gold, #D4AF37)',
    family: t.family || null,
    kind: 'tradition'
  }));

  const ordered = [allItem, ...familyItems, ...traditionItems];
  const byId = Object.create(null);
  ordered.forEach(item => {
    byId[item.id] = item;
  });

  const groups = [{ id: 'all', label: null, items: [allItem] }];
  const assignedIds = new Set();

  familyItems.forEach(fItem => {
    const children = traditionItems.filter(t => t.family === fItem.id);
    children.forEach(c => assignedIds.add(c.id));
    groups.push({
      id: fItem.id,
      label: fItem.name,
      items: [fItem, ...children]
    });
  });

  const orphans = traditionItems.filter(t => !assignedIds.has(t.id));
  if (orphans.length > 0) {
    groups.push({
      id: 'other',
      label: 'Other Traditions',
      items: orphans
    });
  }

  setTraditionModel({ ordered, byId, groups });
}

// Render the top wrapping hero tradition grid
export function renderTraditionHero() {
  const heroEl = document.getElementById('tradition-hero');
  const model = getTraditionModel();
  if (!heroEl || !model) return;

  const pillsHtml = model.ordered.map(item => `
      <button
        type="button"
        class="tradition-pill"
        data-tradition="${escapeHtml(item.id)}"
        aria-pressed="false"
      >
        <span class="tradition-pill-dot" style="--tradition-dot-color: ${escapeHtml(item.color)};"></span>
        <span class="tradition-pill-label">${escapeHtml(item.name)}</span>
        ${TRADITION_CHECK_SVG}
      </button>
    `).join('');

  heroEl.innerHTML = `
      <div class="tradition-hero-header">
        <div class="tradition-hero-eyebrow">
          ${HERO_CROSS_SVG}
          <span>Browse by Tradition</span>
        </div>
        <div class="tradition-hero-status">
          <span class="tradition-hero-status-text" id="tradition-hero-status-text">Showing all traditions</span>
          <button type="button" class="tradition-hero-reset" id="tradition-hero-reset" hidden>Reset to All</button>
        </div>
      </div>
      <div class="tradition-grid" role="group" aria-label="Orthodox traditions">
        ${pillsHtml}
      </div>
    `;
}

// Render the responsive tradition selector overlay (desktop popover / mobile bottom sheet)
export function renderTraditionOverlay() {
  const overlayEl = document.getElementById('tradition-overlay');
  const model = getTraditionModel();
  if (!overlayEl || !model) return;

  const groupsHtml = model.groups.map(group => {
    const headerHtml = group.label
      ? `<div class="tradition-panel-group-label">${escapeHtml(group.label)}</div>`
      : '';

    const optionsHtml = group.items.map(item => {
      const subHtml = item.kind === 'all'
        ? '<span class="tradition-panel-option-sub">Show apps across every tradition</span>'
        : '';
      const tagHtml = item.kind === 'family'
        ? '<span class="tradition-panel-family-tag">All</span>'
        : '';

      return `
          <button
            type="button"
            class="tradition-panel-option"
            data-tradition="${escapeHtml(item.id)}"
            role="radio"
            aria-checked="false"
            tabindex="-1"
          >
            <span class="tradition-panel-option-main">
              <span class="tradition-panel-dot" style="--tradition-dot-color: ${escapeHtml(item.color)};"></span>
              <span class="tradition-panel-option-text">
                <span class="tradition-panel-option-name">${escapeHtml(item.name)}</span>
                ${subHtml}
              </span>
            </span>
            <span class="tradition-panel-option-right">
              ${tagHtml}
              ${PANEL_CHECK_SVG}
            </span>
          </button>
        `;
    }).join('');

    return `<div class="tradition-panel-group">${headerHtml}${optionsHtml}</div>`;
  }).join('');

  overlayEl.innerHTML = `
      <div class="tradition-overlay-backdrop" data-tradition-close></div>
      <div
        class="tradition-panel"
        id="tradition-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tradition-panel-title"
        tabindex="-1"
      >
        <div class="tradition-sheet-handle" aria-hidden="true"></div>
        <div class="tradition-panel-header">
          <h2 class="tradition-panel-title" id="tradition-panel-title">Select Tradition</h2>
          <button type="button" class="tradition-panel-close" data-tradition-close aria-label="Close tradition selector">
            ${PANEL_CLOSE_SVG}
          </button>
        </div>
        <div class="tradition-panel-body" role="radiogroup" aria-labelledby="tradition-panel-title">
          ${groupsHtml}
        </div>
      </div>
    `;
}

// Cache tradition DOM elements once after hero and overlay are rendered
export function cacheTraditionElements() {
  const heroEl = document.getElementById('tradition-hero');
  const overlayEl = document.getElementById('tradition-overlay');
  const chromeEl = document.getElementById('sticky-chrome');
  ui = {
    chromeEl,
    catalogEl: document.getElementById('catalog-container'),
    heroEl,
    heroPills: heroEl ? Array.from(heroEl.querySelectorAll('.tradition-pill[data-tradition]')) : [],
    statusTextEl: document.getElementById('tradition-hero-status-text'),
    resetBtn: document.getElementById('tradition-hero-reset'),
    stickySlot: document.getElementById('sticky-tradition-slot'),
    stickyBtn: document.getElementById('sticky-tradition-btn'),
    stickyDot: document.getElementById('sticky-tradition-dot'),
    stickyLabel: document.getElementById('sticky-tradition-label'),
    overlayEl,
    panelEl: document.getElementById('tradition-panel'),
    overlayOptions: overlayEl ? Array.from(overlayEl.querySelectorAll('.tradition-panel-option[data-tradition]')) : [],
    backgroundLandmarks: [
      chromeEl,
      document.querySelector('main'),
      document.querySelector('footer')
    ].filter(Boolean)
  };
}

function setRovingOption(targetOption) {
  if (!ui || !targetOption) return;
  ui.overlayOptions.forEach(opt => {
    opt.tabIndex = opt === targetOption ? 0 : -1;
  });
}

function resetRovingToChecked() {
  if (!ui || ui.overlayOptions.length === 0) return;
  const activeId = getActiveTradition();
  const checked = ui.overlayOptions.find(opt => opt.getAttribute('data-tradition') === activeId)
    || ui.overlayOptions[0];
  setRovingOption(checked);
}

// Keep hero pills, status header, sticky pill, and overlay options synchronized
export function syncTraditionUI(traditionId) {
  const model = getTraditionModel();
  if (!model || !ui) return;

  const item = model.byId[traditionId] || model.byId.all;
  const activeId = item.id;
  const isFiltered = activeId !== 'all';

  // 1. Hero Grid pills & status header
  ui.heroPills.forEach(pill => {
    const isActive = pill.getAttribute('data-tradition') === activeId;
    pill.classList.toggle('active', isActive);
    pill.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  if (ui.statusTextEl) {
    if (isFiltered) {
      const strong = document.createElement('strong');
      strong.textContent = item.name;
      ui.statusTextEl.replaceChildren(document.createTextNode('Filtering: '), strong);
    } else {
      ui.statusTextEl.textContent = 'Showing all traditions';
    }
  }

  if (ui.resetBtn) {
    ui.resetBtn.hidden = !isFiltered;
  }

  // 2. Compact Sticky Pill
  if (ui.stickyBtn && ui.stickyDot && ui.stickyLabel) {
    ui.stickyDot.style.setProperty('--tradition-dot-color', item.color);
    ui.stickyLabel.textContent = item.shortName;
    ui.stickyBtn.classList.toggle('is-filtered', isFiltered);
    ui.stickyBtn.setAttribute('title', `Tradition: ${item.name}`);
    ui.stickyBtn.setAttribute('aria-label', `Tradition filter: ${item.name}. Open tradition selector`);
  }

  // 3. Responsive Overlay options (aria-checked + roving tabindex)
  ui.overlayOptions.forEach(opt => {
    const isActive = opt.getAttribute('data-tradition') === activeId;
    opt.classList.toggle('active', isActive);
    opt.setAttribute('aria-checked', isActive ? 'true' : 'false');
    opt.tabIndex = isActive ? 0 : -1;
  });
}

// Set active tradition using clean query parameters (no #)
export function setTradition(tradition, { push = true } = {}) {
  const model = getTraditionModel();
  const nextTradition = model && model.byId[tradition] ? tradition : 'all';
  setActiveTradition(nextTradition);
  syncTraditionUI(nextTradition);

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

  if (typeof onTraditionChange === 'function') {
    onTraditionChange();
  }
}

function scrollToCatalogTop() {
  const catalogEl = ui && ui.catalogEl;
  if (!catalogEl) return;
  const chromeHeight = getChromeHeight();
  const targetTop = Math.max(
    0,
    Math.round(catalogEl.getBoundingClientRect().top + window.scrollY - chromeHeight - 12)
  );
  window.scrollTo({
    top: targetTop,
    behavior: prefersReducedMotion() ? 'instant' : 'smooth'
  });
}

function setBackgroundInert(inert) {
  if (!ui) return;
  ui.backgroundLandmarks.forEach(el => {
    el.inert = inert;
  });
}

function clearDesktopPopoverPosition() {
  if (!ui || !ui.panelEl) return;
  ui.panelEl.style.top = '';
  ui.panelEl.style.left = '';
}

function positionDesktopPopover() {
  if (!ui || !ui.panelEl || !ui.stickyBtn) return;
  const rect = ui.stickyBtn.getBoundingClientRect();
  const panelWidth = Math.min(320, window.innerWidth - 24);
  const left = Math.max(12, Math.min(Math.round(rect.left), window.innerWidth - panelWidth - 12));
  const top = Math.max(12, Math.round(rect.bottom + 8));

  ui.panelEl.style.left = `${left}px`;
  ui.panelEl.style.top = `${top}px`;
}

function syncOverlayPresentation() {
  if (MOBILE_MQ.matches) {
    clearDesktopPopoverPosition();
    document.documentElement.classList.add('tradition-sheet-open');
  } else {
    document.documentElement.classList.remove('tradition-sheet-open');
    positionDesktopPopover();
  }
}

function getPanelFocusables() {
  if (!ui || !ui.panelEl) return [];
  return Array.from(
    ui.panelEl.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
  ).filter(el => el.tabIndex >= 0);
}

function openTraditionOverlay() {
  if (!ui || !ui.overlayEl || !ui.stickyBtn || isTraditionOverlayOpen) return;

  isTraditionOverlayOpen = true;
  resetRovingToChecked();
  syncOverlayPresentation();
  setBackgroundInert(true);

  ui.overlayEl.inert = false;
  ui.overlayEl.classList.add('is-open');
  ui.stickyBtn.setAttribute('aria-expanded', 'true');

  const activeOpt = ui.overlayOptions.find(opt => opt.tabIndex === 0) || ui.panelEl;
  if (activeOpt && typeof activeOpt.focus === 'function') {
    activeOpt.focus({ preventScroll: true });
    if (document.activeElement !== activeOpt) {
      requestAnimationFrame(() => {
        if (isTraditionOverlayOpen) {
          activeOpt.focus({ preventScroll: true });
        }
      });
    }
  }
}

function closeTraditionOverlay({ restoreFocus = true } = {}) {
  if (!ui || !ui.overlayEl || !isTraditionOverlayOpen) return;

  isTraditionOverlayOpen = false;
  document.documentElement.classList.remove('tradition-sheet-open');
  setBackgroundInert(false);
  resetRovingToChecked();

  if (ui.stickyBtn) {
    ui.stickyBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus && isStickyPillVisible) {
      ui.stickyBtn.focus({ preventScroll: true });
    } else if (document.activeElement instanceof HTMLElement && ui.overlayEl.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  } else if (document.activeElement instanceof HTMLElement && ui.overlayEl.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  ui.overlayEl.classList.remove('is-open');
  ui.overlayEl.inert = true;
}

function setStickyPillVisible(visible) {
  if (!ui || !ui.stickySlot || isStickyPillVisible === visible) return;

  isStickyPillVisible = visible;

  if (!visible && isTraditionOverlayOpen) {
    closeTraditionOverlay({ restoreFocus: false });
  }

  if (!visible && document.activeElement instanceof HTMLElement && ui.stickySlot.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  ui.stickySlot.classList.toggle('is-visible', visible);
  ui.stickySlot.inert = !visible;

  requestAnimationFrame(updateCategoryScrollFade);
}

export function setupStickyTraditionObserver() {
  if (!ui || !ui.heroEl || typeof IntersectionObserver !== 'function') return;

  const createObserver = () => {
    if (heroObserver) {
      heroObserver.disconnect();
    }
    observedChromeHeight = getChromeHeight();
    heroObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        const pastHero = !entry.isIntersecting && entry.boundingClientRect.bottom <= observedChromeHeight + 6;
        setStickyPillVisible(pastHero);
      },
      {
        root: null,
        rootMargin: `-${observedChromeHeight}px 0px 0px 0px`,
        threshold: 0
      }
    );
    heroObserver.observe(ui.heroEl);
  };

  createObserver();

  const handleChromeResize = () => {
    updateStickyScrollOffset();
    const nextHeight = getChromeHeight();
    if (Math.abs(nextHeight - observedChromeHeight) > 2) {
      createObserver();
    }
    if (isTraditionOverlayOpen && !MOBILE_MQ.matches) {
      positionDesktopPopover();
    }
  };

  if (ui.chromeEl && typeof ResizeObserver === 'function') {
    const chromeRo = new ResizeObserver(handleChromeResize);
    chromeRo.observe(ui.chromeEl);
  }
}

export function setupTraditionEvents({ onChange } = {}) {
  onTraditionChange = onChange || null;
  if (!ui) return;

  if (ui.heroEl) {
    ui.heroEl.addEventListener('click', (e) => {
      const pill = e.target.closest('.tradition-pill[data-tradition]');
      if (pill) {
        setTradition(pill.getAttribute('data-tradition'));
        return;
      }
      if (e.target.closest('#tradition-hero-reset')) {
        setTradition('all');
      }
    });
  }

  if (ui.stickyBtn) {
    ui.stickyBtn.addEventListener('click', () => {
      if (isTraditionOverlayOpen) {
        closeTraditionOverlay();
      } else {
        openTraditionOverlay();
      }
    });
  }

  if (ui.overlayEl) {
    ui.overlayEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-tradition-close]')) {
        closeTraditionOverlay();
        return;
      }
      const option = e.target.closest('.tradition-panel-option[data-tradition]');
      if (option) {
        setTradition(option.getAttribute('data-tradition'));
        closeTraditionOverlay({ restoreFocus: true });
        scrollToCatalogTop();
      }
    });

    ui.overlayEl.addEventListener('keydown', (e) => {
      if (!isTraditionOverlayOpen) return;

      if (e.key === 'Tab') {
        const focusables = getPanelFocusables();
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !ui.panelEl.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !ui.panelEl.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        const options = ui.overlayOptions;
        if (options.length === 0) return;
        e.preventDefault();
        const currentIdx = options.indexOf(document.activeElement);
        let nextIdx;
        if (e.key === 'Home') {
          nextIdx = 0;
        } else if (e.key === 'End') {
          nextIdx = options.length - 1;
        } else if (e.key === 'ArrowDown') {
          nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % options.length;
        } else {
          nextIdx = currentIdx === -1 ? options.length - 1 : (currentIdx - 1 + options.length) % options.length;
        }
        const target = options[nextIdx];
        setRovingOption(target);
        target.focus();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!isTraditionOverlayOpen || e.key !== 'Escape') return;
    const lightbox = document.getElementById('lightbox-modal');
    if (lightbox && lightbox.classList.contains('active')) return;
    e.preventDefault();
    closeTraditionOverlay();
  });

  MOBILE_MQ.addEventListener('change', () => {
    if (MOBILE_MQ.matches) {
      clearDesktopPopoverPosition();
    }
    if (isTraditionOverlayOpen) {
      syncOverlayPresentation();
    }
  });

  window.addEventListener('scroll', () => {
    if (isTraditionOverlayOpen && !MOBILE_MQ.matches) {
      positionDesktopPopover();
    }
  }, { passive: true });
}
