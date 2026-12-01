/**
 * OrthodoxApps — Catalog Matching, Sorting & Card Rendering
 */

import {
  getActiveTradition,
  getAllResources,
  getCategories,
  getClientOS,
  getTraditionModel
} from './state.js?v=dd95d20a25';
import { categoryIconHtml, escapeHtml, getFallbackIconSvg } from './util.js?v=dd95d20a25';
import { renderDeveloperCorner } from './devhub.js?v=dd95d20a25';
import { syncActiveCategoryOnScroll, updateCategoryScrollFade } from './categories.js?v=dd95d20a25';

// Smart OS-based sorting with Oldest-First ordering for websites/APIs
export function sortResourcesForDevice(resources, os) {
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

// Determine if resource matches selected tradition filter using the single tradition model.
//   resource.tradition = the tradition file it was added to (who made it)
//   resource.audience  = tradition | oriental | eastern | orthodox | christian (who it is for)
export function matchesTradition(resource, selectedTradition) {
  if (selectedTradition === 'all') return true;

  const model = getTraditionModel();
  if (!model) return true;

  const selected = model.byId[selectedTradition];
  if (!selected || selected.kind === 'all') return true;

  const creator = model.byId[resource.tradition];
  const audience = resource.audience || 'tradition';

  // 1. Pan-Orthodox and pan-Christian apps appear under every filter
  if (audience === 'orthodox' || audience === 'christian') return true;

  // 2. Family filters (Oriental / Eastern): apps made in that family, or aimed at the whole family
  if (selected.kind === 'family') {
    return Boolean((creator && creator.family === selected.id) || audience === selected.id);
  }

  // 3. A single tradition: apps made in it, or aimed at its whole family
  return Boolean(resource.tradition === selected.id || (selected.family && audience === selected.family));
}

// Render App Card
export function renderCard(resource) {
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
    : `<div class="app-icon">${getFallbackIconSvg()}</div>`;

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

// Render Main Catalog Feeds
export function renderCatalog() {
  const container = document.getElementById('catalog-container');
  if (!container) return;

  const activeTradition = getActiveTradition();
  const traditionFiltered = getAllResources().filter(item => matchesTradition(item, activeTradition));
  const sortedItems = sortResourcesForDevice(traditionFiltered, getClientOS());
  const categories = getCategories();

  let html = '';

  categories.forEach(category => {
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
  categories.forEach(category => {
    const chip = document.querySelector(`.category-chip[data-category="category-${category.id}"]`);
    const section = document.getElementById(`category-${category.id}`);
    if (chip) {
      chip.style.display = section ? 'inline-flex' : 'none';
    }
  });

  syncActiveCategoryOnScroll();
  requestAnimationFrame(updateCategoryScrollFade);
}
