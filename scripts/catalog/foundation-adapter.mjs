import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { componentCatalogHref, componentCatalogPath } from "../lib/component-api-routing.mjs";
import { hasCatalogPage } from "../lib/catalog-scope.mjs";

// Foundation pages each foundation page links to. Only foundation pages the
// catalog builds appear here.
const FOUNDATION_RELATED_PAGES = {
  accessibility: ["typography"],
  "color-primitives": ["color-semantics"],
  "color-semantics": ["color-primitives"],
};

function toPosix(file) {
  return file.split(path.sep).join("/");
}

// Small words stay lowercase after the first word: "Table of Contents".
const SMALL_TITLE_WORDS = new Set(["of", "and"]);

function titleFromSlug(slug) {
  return slug
    .split("-")
    .map((part, index) => (index > 0 && SMALL_TITLE_WORDS.has(part)
      ? part
      : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" ");
}

function stripTags(value = "") {
  return String(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function catalogHref(group, slug) {
  return group === "foundations"
    ? `${slug}.html`
    : `../${group}/${slug}.html`;
}

// Components documented on another component's page (catalog.page
// "companion"), read from their recipes (generated/registry): the link to each
// one (href, by slug) and the component a link to that page, mode and anchor
// names (slugAt, by "/components/<page>.html?mode=…#…").
const componentCompanionRoutesByRoot = new Map();

function componentCompanionRoutes(repoRoot) {
  if (componentCompanionRoutesByRoot.has(repoRoot)) return componentCompanionRoutesByRoot.get(repoRoot);
  const routes = { href: new Map(), slugAt: new Map() };
  const dir = path.join(repoRoot, "generated/registry");
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    const registry = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    if (registry.catalog?.page !== "companion") continue;
    routes.href.set(registry.slug, componentCatalogHref(registry));
    routes.slugAt.set(componentCatalogPath(registry), registry.slug);
  }
  componentCompanionRoutesByRoot.set(repoRoot, routes);
  return routes;
}

function catalogReference(group, slug, label = "", companionRoutes) {
  return {
    label: label || titleFromSlug(slug),
    href: (group === "components" && companionRoutes.href.get(slug)) || catalogHref(group, slug),
  };
}

function foundationRelationships(recipe, sectionsHtml, repoRoot) {
  const companionRoutes = componentCompanionRoutes(repoRoot);
  const groups = {
    foundations: new Map(),
    components: new Map(),
    patterns: new Map(),
  };
  // The first label for a slug wins: the explicit related-page list carries
  // the canonical label, and a later authored link never replaces it.
  const add = (group, slug, label = "") => {
    if (
      !groups[group] ||
      !slug ||
      groups[group].has(slug) ||
      (group === "foundations" && slug === recipe.slug) ||
      (group !== "foundations" && !hasCatalogPage(slug))
    ) {
      return;
    }
    groups[group].set(slug, catalogReference(group, slug, label, companionRoutes));
  };

  for (const slug of FOUNDATION_RELATED_PAGES[recipe.slug] ?? []) {
    add("foundations", slug);
  }

  // Declared sources carry canonical names; authored links only add pages the
  // recipe does not already name.
  for (const source of recipe.source ?? []) {
    const componentMatch = source.match(/^src\/components\/([^/]+)\/(.*)$/);
    const component = componentMatch &&
      [
        "",
        `${componentMatch[1]}.recipe.ts`,
        `${componentMatch[1]}.contract.json`,
      ].includes(componentMatch[2])
      ? componentMatch[1]
      : "";
    const pattern = source.match(/^src\/patterns\/([^/]+)/)?.[1];
    if (component) add("components", component);
    if (pattern) add("patterns", pattern);
  }

  for (const match of String(sectionsHtml ?? "").matchAll(
    /<a\b[^>]*\bhref="([^"]*(?:foundations|components|patterns)\/([^/"#?]+)\.html(\?[^"#]*)?(?:#[^"]*)?)"[^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    const href = match[1];
    const group = href.match(/(?:^|\/)(foundations|components|patterns)\//i)?.[1]?.toLowerCase();
    // A link to where a component documented on another page lives names
    // that component; any other link with a query is not a page reference.
    const documented = group === "components"
      ? companionRoutes.slugAt.get(`/${href.match(/components\/.*$/)[0]}`)
      : undefined;
    if (!documented && match[3]) continue;
    // A link that holds a whole Text Composition names its title slot, never
    // the body and tag text. A link card's link is its title, so its text is
    // the label as it is.
    const inner = match[4];
    const cardTitle = inner.match(/data-composition-role="title"[^>]*>([\s\S]*?)<\/[a-z0-9-]+>/i)?.[1];
    add(group, documented ?? match[2], stripTags(cardTitle ?? inner));
  }

  return [
    ...(Array.isArray(recipe.relationships) ? recipe.relationships : []),
    { label: "Related foundations", items: [...groups.foundations.values()] },
    { label: "Related components", items: [...groups.components.values()] },
    { label: "Related patterns", items: [...groups.patterns.values()] },
  ];
}

function fromCatalogOutput(src, output, repoRoot) {
  if (!src || /^(https?:)?\/\//.test(src) || src.startsWith("#")) return "";
  const outputDir = path.dirname(path.join(repoRoot, output));
  return toPosix(path.relative(repoRoot, path.resolve(outputDir, src)));
}

export function foundationPreviewIframeSources(recipe, sectionsHtml, repoRoot) {
  if (recipe.kind !== "foundation" || !recipe.output) return [];
  const sources = [];
  for (const match of String(sectionsHtml ?? "").matchAll(/<iframe\b[^>]*\bsrc="([^"]+)"[^>]*>/g)) {
    const source = fromCatalogOutput(match[1], recipe.output, repoRoot);
    if (source) sources.push(source);
  }
  return [...new Set(sources)];
}

export function enrichFoundationRecipe(recipe, { sectionsHtml, repoRoot }) {
  if (recipe.kind !== "foundation") return recipe;
  const relationships = foundationRelationships(recipe, sectionsHtml, repoRoot);
  if (!recipe.preview) {
    return {
      ...recipe,
      relationships,
    };
  }
  const previewSources = Array.isArray(recipe.preview.source) ? recipe.preview.source : [];
  if (previewSources.length > 0) {
    return {
      ...recipe,
      relationships,
    };
  }

  const iframeSources = foundationPreviewIframeSources(recipe, sectionsHtml, repoRoot);
  if (iframeSources.length === 0) {
    return {
      ...recipe,
      relationships,
    };
  }

  return {
    ...recipe,
    relationships,
    preview: {
      ...recipe.preview,
      source: iframeSources,
    },
  };
}

export function validateFoundationRecipe(recipe, { sectionsHtml, repoRoot }) {
  if (recipe.kind !== "foundation") return [];
  const errors = [];
  const sourceRefs = [
    ...(Array.isArray(recipe.source) ? recipe.source : []),
    ...(recipe.preview && Array.isArray(recipe.preview.source) ? recipe.preview.source : []),
  ];

  for (const source of sourceRefs) {
    if (source.includes("{") || source.includes("}") || source.includes("**") || source.includes(" + ") || source.startsWith("source:")) {
      errors.push(`foundation source must be a concrete file, directory, or ADR reference: ${source}`);
    }
  }

  if (recipe.preview) {
    const previewSources = Array.isArray(recipe.preview.source) ? recipe.preview.source : [];
    if (previewSources.length === 0) {
      errors.push("foundation previews must declare preview.source.");
    }
  }

  const iframeSources = foundationPreviewIframeSources(recipe, sectionsHtml, repoRoot);
  if (iframeSources.length > 0) {
    const declared = new Set(recipe.preview?.source ?? []);
    for (const source of iframeSources) {
      if (!declared.has(source)) {
        errors.push(`foundation doc-preview iframe source is missing from preview.source: ${source}`);
      }
    }
  }

  return errors;
}
