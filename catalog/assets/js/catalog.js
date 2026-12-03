// Catalog — static-first entry point.
// HTML pages link nanaos.css and catalog.css directly so the catalog works from
// any static server. This script only adds behavior and the shared nav shell.

import { mountShell } from './shell.js';
import { mountVariantNotes } from './variant-notes.js';
import { registerCatalogPageElements } from './catalog-element-loader.js';
import { mountGlobalFocusRing } from '../../../src/capabilities/interaction/global-focus-ring.mjs';
import '../../../src/components/toggle/toggle.js';
import '../../../src/catalog/surface-state.js';
import '../../../src/capabilities/interaction/reorder-handle/reorder-handle.js';

// Stylesheets belong to the HTML shell. Vite rewrites new URL(...css,
// import.meta.url) to /@fs URLs, which can attach a second, cached copy after
// the current stylesheet and override freshly generated semantic values.

const ready = (fn) => {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true });
  } else {
    fn();
  }
};

// The catalog mounts the Global Focus Ring on the region that demonstrates it
// (Button Behaviors, and the Focus Source Playground while its focus-ring is
// global); every other page keeps the standard focus ring. A Playground
// renders its stage again on every change, so the region is looked for again
// after each render, and the ring moves to the new region or is released.
let releaseGlobalFocusPreview = null;
let globalFocusPreview = null;
function initGlobalFocusPreview() {
  const preview = document.querySelector('[data-global-focus-ring-preview]');
  if (preview && preview === globalFocusPreview) return;
  releaseGlobalFocusPreview?.();
  globalFocusPreview = preview;
  releaseGlobalFocusPreview = preview ? mountGlobalFocusRing(preview) : null;
}
document.addEventListener('catalog:playground-rendered', initGlobalFocusPreview);

const CATALOG_TABLE_LAYOUT_CLASS = 'content-layout__breakout';
const CATALOG_TABLE_LAYOUT_SIZE = '1200';
let catalogTableLayoutObserver = null;

function applyCatalogTableLayout(root = document) {
  const tables = [];
  if (root instanceof Element && root.matches('n-table:not(n-table-of-contents)')) tables.push(root);
  if (root.querySelectorAll) tables.push(...root.querySelectorAll('n-table:not(n-table-of-contents)'));
  tables.forEach((table) => {
    // A host that declares its own lane (the Relationships table) keeps it.
    if (table.hasAttribute('data-lane')) return;
    table.classList.add(CATALOG_TABLE_LAYOUT_CLASS);
    table.setAttribute('data-lane', CATALOG_TABLE_LAYOUT_SIZE);
  });
}

function initCatalogTableLayout() {
  applyCatalogTableLayout();
  if (catalogTableLayoutObserver || !document.body) return;
  catalogTableLayoutObserver = new MutationObserver((records) => {
    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) applyCatalogTableLayout(node);
      });
    });
  });
  catalogTableLayoutObserver.observe(document.body, { childList: true, subtree: true });
}

// Surface-elevation ladder (Color foundation): each [data-surface-out] box gets
// its background from the data-surface rule; label it with the resolved
// OKLCH lightness and re-probe whenever the theme flips. Runs on first load and on
// every catalog SPA navigation, so the readouts populate even when the Surface
// elevation subpage is reached without a full reload. No-op when absent.
let surfaceReadoutObserver = null;
function probeSurfaceReadouts() {
  const lum = (value) => {
    const text = String(value);
    const ok = text.match(/oklch\(\s*([\d.]+)/);
    if (ok) return Math.round(parseFloat(ok[1]) * 100);
    const rgb = text.match(/\d+/g);
    return rgb ? Math.round(((0.2126 * +rgb[0] + 0.7152 * +rgb[1] + 0.0722 * +rgb[2]) / 255) * 100) : '?';
  };
  document.querySelectorAll('[data-surface-out]').forEach((out) => {
    const box = out.closest('[data-surface]');
    if (box) out.textContent = `${lum(getComputedStyle(box).backgroundColor)}%`;
  });
}
function initSurfaceReadouts() {
  if (!document.querySelector('[data-surface-out]')) return;
  probeSurfaceReadouts();
  if (!surfaceReadoutObserver) {
    surfaceReadoutObserver = new MutationObserver(() => probeSurfaceReadouts());
    surfaceReadoutObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }
}
document.addEventListener('catalog:page-ready', (event) => {
  initGlobalFocusPreview();
  initCatalogTableLayout();
  initSurfaceReadouts();
  mountVariantNotes(event.detail?.root || document);
});

ready(() => {
  initCatalogTableLayout();
  // Insert the shell synchronously before page DOMContentLoaded initializers.
  // Async registration must never leave those initializers attached to the
  // authored tree that mountShell replaces.
  mountShell();
  initGlobalFocusPreview();
  void registerCatalogPageElements(document).catch(error => console.error('Catalog components unavailable.', error));
  mountVariantNotes();
  initSurfaceReadouts();
});
