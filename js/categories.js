/**
 * OrthodoxApps — Category Chips, Scroll-Spy, Scroll Fades & Sticky Offset
 */

import {
  getCategories,
  getDevhub,
  getSectionIds,
  sectionIdFor,
  setCategoryModel
} from './state.js?v=dd95d20a25';
import { categoryIconHtml, escapeHtml, prefersReducedMotion } from './util.js?v=dd95d20a25';

// Load categories from data/meta.json. Throws if they are missing, so a stale or
// broken meta.json shows the load-error message instead of an empty page.
export function initCategories(rawCategories) {
  if (!Array.isArray(rawCategories) || rawCategories.length === 0) {
    throw new Error('data/meta.json has no categories (rebuild with scripts/build_catalog.py)');
  }
  setCategoryModel({
    categories: rawCategories.filter(c => c.kind !== 'devhub'),
    devhub: rawCategories.find(c => c.kind === 'devhub') || null,
    sectionIds: rawCategories.map(sectionIdFor)
  });
}

// Render the category chips: card-grid categories in file order, then the Developer APIs panel
export function renderCategoryChips() {
  const container = document.getElementById('category-container');
  if (!container) return;

  const categories = getCategories();
  const devhub = getDevhub();
  const ordered = devhub ? [...categories, devhub] : categories;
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

export function getChromeHeight() {
  const chrome = document.getElementById('sticky-chrome');
  return chrome ? Math.round(chrome.offsetHeight) : 112;
}

export function updateStickyScrollOffset() {
  const chrome = document.getElementById('sticky-chrome');
  if (!chrome) return;
  const height = chrome.offsetHeight;
  if (height > 0) {
    document.documentElement.style.setProperty('--sticky-scroll-offset', `${Math.round(height + 14)}px`);
  }
}

export function updateCategoryScrollFade() {
  const scrollWrap = document.getElementById('category-scroll-wrap');
  const container = document.getElementById('category-container');
  if (!scrollWrap || !container) return;

  const maxScroll = container.scrollWidth - container.clientWidth;
  if (maxScroll <= 4) {
    scrollWrap.classList.remove('has-scroll-left', 'has-scroll-right');
    return;
  }

  const scrollLeft = container.scrollLeft;
  scrollWrap.classList.toggle('has-scroll-left', scrollLeft > 4);
  scrollWrap.classList.toggle('has-scroll-right', scrollLeft < maxScroll - 4);
}

export function scrollToCategory(sectionId) {
  const targetEl = document.getElementById(sectionId);
  if (!targetEl) return;

  targetEl.scrollIntoView({
    behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    block: 'start'
  });
  updateActiveCategoryChip(sectionId);
}

export function updateActiveCategoryChip(sectionId) {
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
    container.scrollTo({
      left: targetScroll,
      behavior: prefersReducedMotion() ? 'instant' : 'smooth'
    });
  }
}

export function syncActiveCategoryOnScroll() {
  const visibleSections = getSectionIds()
    .map(id => document.getElementById(id))
    .filter(Boolean);

  if (visibleSections.length === 0) return;

  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (atBottom) {
    updateActiveCategoryChip(visibleSections[visibleSections.length - 1].id);
    return;
  }

  const offset = getChromeHeight() + 24;
  const scrollPos = window.scrollY + offset;

  let currentSectionId = visibleSections[0].id;
  for (const el of visibleSections) {
    if (el.offsetTop <= scrollPos) {
      currentSectionId = el.id;
    }
  }
  updateActiveCategoryChip(currentSectionId);
}

export function setupCategoryScrollFade() {
  const container = document.getElementById('category-container');
  if (!container) return;

  let scrollFadeRaf = null;
  container.addEventListener('scroll', () => {
    if (scrollFadeRaf) return;
    scrollFadeRaf = requestAnimationFrame(() => {
      scrollFadeRaf = null;
      updateCategoryScrollFade();
    });
  }, { passive: true });

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(updateCategoryScrollFade);
    ro.observe(container);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      updateCategoryScrollFade();
      updateStickyScrollOffset();
    });
  }

  requestAnimationFrame(updateCategoryScrollFade);
}

export function setupScrollSpy() {
  let scrollTimeout = null;
  window.addEventListener('scroll', () => {
    if (scrollTimeout) return;
    scrollTimeout = setTimeout(() => {
      scrollTimeout = null;
      syncActiveCategoryOnScroll();
    }, 80);
  }, { passive: true });
}
