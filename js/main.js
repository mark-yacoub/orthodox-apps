/**
 * OrthodoxApps — Application Bootstrap
 */

import { setAllResources, setClientOS } from './state.js?v=dd95d20a25';
import { detectOS } from './util.js?v=dd95d20a25';
import {
  initCategories,
  renderCategoryChips,
  scrollToCategory,
  setupCategoryScrollFade,
  setupScrollSpy,
  updateStickyScrollOffset
} from './categories.js?v=dd95d20a25';
import {
  cacheTraditionElements,
  initTraditions,
  renderTraditionHero,
  renderTraditionOverlay,
  setTradition,
  setupStickyTraditionObserver,
  setupTraditionEvents
} from './traditions.js?v=dd95d20a25';
import { renderCatalog } from './catalog.js?v=dd95d20a25';
import { openLightbox, setupLightboxEvents } from './lightbox.js?v=dd95d20a25';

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

function getQueryTradition() {
  const params = new URLSearchParams(window.location.search);
  return params.get('tradition') || 'all';
}

async function initApp() {
  setClientOS(detectOS());
  setupDelegatedEvents();
  setupLightboxEvents();

  try {
    const [res, metaRes] = await Promise.all([fetch('data/resources.json'), fetch('data/meta.json')]);
    if (!res.ok) throw new Error(`Failed to load resources.json (HTTP ${res.status})`);
    if (!metaRes.ok) throw new Error(`Failed to load meta.json (HTTP ${metaRes.status})`);

    const meta = await metaRes.json();
    setAllResources(await res.json());

    initCategories(meta.categories);
    initTraditions(meta);
    renderTraditionHero();
    renderTraditionOverlay();
    cacheTraditionElements();
    renderCategoryChips();

    setupTraditionEvents({ onChange: renderCatalog });
    setupStickyTraditionObserver();
    setupCategoryScrollFade();
    setupScrollSpy();
    updateStickyScrollOffset();

    setTradition(getQueryTradition(), { push: false });

    window.addEventListener('popstate', () => {
      setTradition(getQueryTradition(), { push: false });
    });
  } catch (err) {
    console.error('[OrthodoxApps] Failed to load catalog:', err);
    const catalogContainer = document.getElementById('catalog-container');
    if (catalogContainer) {
      catalogContainer.innerHTML = `
        <div style="text-align: center; padding: 4rem 1rem; color: #EF4444;">
          Failed to load applications catalog. Please refresh the page.
        </div>
      `;
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
