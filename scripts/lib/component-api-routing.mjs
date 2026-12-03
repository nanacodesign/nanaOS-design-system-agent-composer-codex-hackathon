import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hasCatalogPage } from "./catalog-scope.mjs";
import { resolvePatternCatalogRoute } from "./pattern-catalog-routing.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const CATALOG_HREF_PATTERN = /^\.\.\/(components|patterns)\/([A-Za-z0-9][A-Za-z0-9_-]*)\.html(?:\?mode=([A-Za-z0-9_-]+))?(?:#([A-Za-z0-9][A-Za-z0-9_.:-]*))?$/u;

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// The catalog page that documents a component, from the site root: its own
// page, or, for a recipe documented on another component's page
// (catalog.page "companion"), that page in the recipe's mode at its anchor.
// null for a component the catalog documents on no page (catalog-scope.mjs).
export function componentCatalogPath(registry) {
  const catalog = registry?.catalog ?? {};
  const targetSlug = catalog.targetSlug ?? registry?.slug;
  if (!targetSlug) {
    throw new Error("Component API routing requires a registry slug or catalog targetSlug");
  }
  if (!hasCatalogPage(targetSlug)) return null;
  const anchor = catalog.anchor ? `#${catalog.anchor}` : "";
  const mode = catalog.mode ? `?mode=${encodeURIComponent(catalog.mode)}` : "";
  return `/components/${targetSlug}.html${mode}${anchor}`;
}

// The same page, relative to a page in another catalog group; null when the
// catalog has no page for it.
export function componentCatalogHref(registry) {
  const catalogPath = componentCatalogPath(registry);
  return catalogPath ? `..${catalogPath}` : null;
}

export function patternCatalogHref(slug, { root = repoRoot } = {}) {
  return hasCatalogPage(slug) ? `..${resolvePatternCatalogRoute(root, slug).url}` : null;
}

export function parseCatalogHref(href) {
  const match = String(href).match(CATALOG_HREF_PATTERN);
  if (!match) return null;
  return {
    group: match[1],
    slug: match[2],
    anchor: match[4] ?? "",
    ...(match[3] ? { mode: match[3] } : {}),
  };
}

export async function validateCatalogHref(href, { root }) {
  const target = parseCatalogHref(href);
  if (!target) {
    return "must use a relative ../components|patterns/<slug>.html catalog href";
  }

  const file = path.join(root, "catalog", target.group, `${target.slug}.html`);
  let html;
  try {
    html = await fs.readFile(file, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") {
      return `target file catalog/${target.group}/${target.slug}.html does not exist`;
    }
    throw error;
  }

  if (target.anchor) {
    const anchorPattern = new RegExp(
      `\\b(?:id|name)\\s*=\\s*[\"']${escapeRegExp(target.anchor)}[\"']`,
      "u",
    );
    if (!anchorPattern.test(html)) {
      return `target anchor #${target.anchor} does not exist in catalog/${target.group}/${target.slug}.html`;
    }
  }

  if (target.mode && !html.includes(`data-mode-target="${target.mode}"`) &&
      !html.includes(`data-catalog-family-member="${target.mode}"`)) {
    return `target mode ${target.mode} does not exist in catalog/${target.group}/${target.slug}.html`;
  }

  return null;
}
