/**
 * OrthodoxApps — Shared DOM, OS, and SVG Icon Utilities
 */

// Built-in SVG icons a category can use via `icon_svg` in apps/_categories.toml.
// Keep the keys in sync with CATEGORY_SVGS in scripts/build_catalog.py.
const crossSvg = size =>
  `<svg class="scripture-cross-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M11 2v6H5v3h6v11h2V11h6V8h-6V2h-2z"/></svg>`;

export const SVG_ICONS = {
  cross: { section: crossSvg(18), chip: crossSvg(14) }
};

export const TRADITION_CHECK_SVG =
  '<svg class="tradition-pill-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

export const PANEL_CHECK_SVG =
  '<svg class="tradition-panel-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

export const HERO_CROSS_SVG =
  '<svg class="tradition-hero-eyebrow-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11 2v6H5v3h6v11h2V11h6V8h-6V2h-2z"/></svg>';

export const PANEL_CLOSE_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

export function detectOS() {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  if (/android/i.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) return 'ios';
  if (/Macintosh|Mac OS X/.test(ua)) return 'macos';
  return 'desktop';
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Icon markup for a category. Emoji are escaped; SVGs come only from the built-in SVG_ICONS.
export function categoryIconHtml(category, size) {
  const svg = category.iconSvg && SVG_ICONS[category.iconSvg];
  return svg ? svg[size] : escapeHtml(category.icon);
}

// Render fallback icon SVG for apps without a custom or store icon
export function getFallbackIconSvg() {
  return `
    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
      <path d="M11 2v6H5v4h6v10h2V12h6V8h-6V2h-2z" />
    </svg>
  `;
}
