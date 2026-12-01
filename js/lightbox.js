/**
 * OrthodoxApps — Fullscreen Screenshot Lightbox Carousel Controller
 */

import { getAllResources } from './state.js?v=dd95d20a25';
import { escapeHtml, getFallbackIconSvg } from './util.js?v=dd95d20a25';

let currentLightboxResource = null;
let currentLightboxIndex = 0;
let lightboxTriggerEl = null;
let touchStartX = 0;
let touchStartY = 0;

function renderLightboxShell(modal, resource) {
  const title = escapeHtml(resource.title);
  const developer = escapeHtml(resource.developer);
  const screenshots = resource.screenshots;
  const total = screenshots.length;

  const iconHtml = resource.iconUrl
    ? `<img src="${escapeHtml(resource.iconUrl)}" alt="${title}" class="lightbox-app-icon" />`
    : `<div class="lightbox-app-icon">${getFallbackIconSvg()}</div>`;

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

export function openLightbox(resourceId, initialIndex = 0) {
  const resource = getAllResources().find(r => r.id === resourceId);
  if (!resource || !resource.screenshots || resource.screenshots.length === 0) return;

  lightboxTriggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  currentLightboxResource = resource;
  currentLightboxIndex = Math.max(0, Math.min(initialIndex, resource.screenshots.length - 1));

  document.body.classList.add('lightbox-open');
  const modal = document.getElementById('lightbox-modal');
  if (!modal) return;

  renderLightboxShell(modal, resource);
  updateLightboxSlide();
  modal.setAttribute('aria-hidden', 'false');
  modal.classList.add('active');
  modal.focus();
}

export function closeLightbox() {
  const modal = document.getElementById('lightbox-modal');
  if (!modal) return;

  if (lightboxTriggerEl && lightboxTriggerEl.isConnected) {
    lightboxTriggerEl.focus({ preventScroll: true });
  } else if (document.activeElement instanceof HTMLElement && modal.contains(document.activeElement)) {
    document.activeElement.blur();
  }
  lightboxTriggerEl = null;

  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lightbox-open');
  currentLightboxResource = null;
}

export function setupLightboxEvents() {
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
