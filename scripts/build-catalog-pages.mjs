#!/usr/bin/env node

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertCatalogPageRecipe } from "./catalog/catalog-page-recipe-schema.mjs";
import { resolveCatalogPageSource } from "./catalog/catalog-page-source.mjs";
import { normalizeCatalogTableHosts, renderCatalogPage } from "./catalog/page-renderer.mjs";
import { patternGuideRecipe } from "./catalog/pattern-adapter.mjs";
import { hasCatalogPage } from "./lib/catalog-scope.mjs";
import { parseChangelog, renderChangelogSections } from "./catalog/changelog-markdown.mjs";
import { renderReferenceCatalogPage } from "./catalog/reference-page-builder.mjs";
import {
  buildCatalog,
  buildGenericCatalog,
  buildPreviewExamples,
  loadCatalogComponentPatternUsage,
  removeGeneratedHtml,
  writeGeneratedHtml,
} from "./catalog/recipe-pages.mjs";
import { resolvePatternCatalogRoute } from "./lib/pattern-catalog-routing.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);

const GROUP_LABELS = {
  about: "About",
  components: "Components",
  foundations: "Foundations",
  patterns: "Patterns",
};
const CATALOG_SEARCH_GROUPS = ["about", "components", "foundations", "patterns"];
const CATALOG_SEARCH_INDEX_FILE = r("catalog/data/catalog-search.json");

async function pathExists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function ensureDir(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

async function writeText(file, text) {
  await ensureDir(file);
  const normalized = text.endsWith("\n") ? text : `${text}\n`;
  let current = "";
  try {
    current = await fs.readFile(file, "utf8");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  if (current !== normalized) {
    await fs.writeFile(file, normalized, "utf8");
  }
}

async function collectCatalogHtmlFiles(dir) {
  if (!(await pathExists(dir))) return [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectCatalogHtmlFiles(file));
      continue;
    }
    if (entry.name.endsWith(".html")) files.push(file);
  }
  return files.sort();
}

function decodeHtmlEntities(value = "") {
  return String(value)
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function stripSearchHtml(value = "") {
  return decodeHtmlEntities(String(value)
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function matchOne(html, regex) {
  return html.match(regex)?.[1] ?? "";
}

function catalogHrefForFile(file) {
  const rel = path.relative(r("catalog"), file).replaceAll(path.sep, "/");
  if (rel === "index.html") return "/";
  return `/${rel.replace(/\/index\.html$/, "/")}`;
}

function catalogGroupForFile(file) {
  const rel = path.relative(r("catalog"), file).replaceAll(path.sep, "/");
  const group = rel.split("/")[0];
  return GROUP_LABELS[group] || "Catalog";
}

function catalogSearchEntryFromHtml(file, html) {
  const id = matchOne(html, /<body\b[^>]*\bdata-page="([^"]+)"/);
  if (!id) return null;

  const rawTitle = matchOne(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/)
    || matchOne(html, /<title>([\s\S]*?)<\/title>/).replace(/\s+-\s+nanaOS\s*$/i, "");
  const description = matchOne(html, /<meta\b[^>]*\bname="description"[^>]*\bcontent="([^"]*)"/i);
  const article = matchOne(html, /<article\b[^>]*>([\s\S]*?)<\/article>/i) || html;
  const headingText = [...article.matchAll(/<h[2-3]\b[^>]*>([\s\S]*?)<\/h[2-3]>/gi)]
    .map((match) => stripSearchHtml(match[1]))
    .filter(Boolean)
    .join(" ");

  return {
    id,
    href: catalogHrefForFile(file),
    group: catalogGroupForFile(file),
    title: stripSearchHtml(rawTitle),
    description: stripSearchHtml(description),
    headings: headingText,
    text: stripSearchHtml(article),
    source: path.relative(repoRoot, file).replaceAll(path.sep, "/"),
  };
}

async function buildCatalogSearchIndex() {
  const files = [];
  const homeFile = r("catalog/index.html");
  if (await pathExists(homeFile)) files.push(homeFile);
  for (const group of CATALOG_SEARCH_GROUPS) {
    files.push(...await collectCatalogHtmlFiles(r("catalog", group)));
  }

  const entries = [];
  const seen = new Set();
  for (const file of files) {
    const html = await fs.readFile(file, "utf8");
    const entry = catalogSearchEntryFromHtml(file, html);
    if (!entry || seen.has(entry.id)) continue;
    entries.push(entry);
    seen.add(entry.id);
  }

  const index = {
    _generated: "Generated by scripts/build-catalog-pages.mjs. Do not edit by hand.",
    version: "0.1.0",
    sources: [
      "catalog/index.html",
      ...CATALOG_SEARCH_GROUPS.map((group) => `catalog/${group}/**/*.html`),
    ],
    entries,
  };

  await writeText(CATALOG_SEARCH_INDEX_FILE, JSON.stringify(index, null, 2));
  console.error(`[build-catalog-pages] generated catalog/data/catalog-search.json`);
}

async function collectCatalogRecipes(dir = r("src/catalog/pages")) {
  if (!(await pathExists(dir))) return [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectCatalogRecipes(file));
      continue;
    }
    if (entry.name.endsWith(".catalog.json")) {
      files.push(path.relative(repoRoot, file));
    }
  }
  return files.sort();
}

async function collectPatternGuideFiles(dir = r("src/patterns")) {
  if (!(await pathExists(dir))) return [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectPatternGuideFiles(file));
      continue;
    }
    if (entry.name.endsWith(".guide.json")) {
      files.push(path.relative(repoRoot, file));
    }
  }
  return files.sort();
}

async function readRecipe(file) {
  const recipe = JSON.parse(await fs.readFile(r(file), "utf8"));
  assertCatalogPageRecipe(recipe, file);
  return recipe;
}

async function readOptional(file) {
  if (!file) return "";
  return fs.readFile(r(file), "utf8");
}

function recipeMetaTags(recipe) {
  if (Array.isArray(recipe.metaTags) && recipe.metaTags.length > 0) return recipe.metaTags;
  return [
    recipe.updated ? `updated: ${recipe.updated}` : "",
    recipe.dataPage ? `id: ${recipe.dataPage}` : "",
    ...(Array.isArray(recipe.source) ? recipe.source : []),
  ].filter(Boolean);
}

async function buildCatalogRecipe(recipe, generatedSource) {
  let sectionsHtml = recipe.sections.html ?? (
    recipe.sections.source?.endsWith(".md")
      ? renderChangelogSections(await readOptional(recipe.sections.source), recipe.sections.source)
      : await readOptional(recipe.sections.source)
  );
  const headHtml = await readOptional(recipe.sections.head);
  sectionsHtml = await fillContractCounts(sectionsHtml, recipe.sections.source ?? recipe.title);
  const resolved = await resolveCatalogPageSource(recipe, {
    sectionsHtml,
    repoRoot,
  });
  const adaptedRecipe = resolved.recipe;
  sectionsHtml = resolved.sectionsHtml;
  if (resolved.errors.length > 0) {
    throw new Error(`Invalid catalog page source for ${recipe.title}:\n${resolved.errors.map((error) => `  - ${error}`).join("\n")}`);
  }
  assertCatalogPageRecipe(adaptedRecipe, generatedSource[0] ?? "Catalog Page Recipe");
  const output = adaptedRecipe.output || `catalog/${adaptedRecipe.group}/${adaptedRecipe.slug}.html`;

  const html = ["component", "pattern"].includes(adaptedRecipe.kind)
    ? renderReferenceCatalogPage({
        recipe: adaptedRecipe,
        generatedSource,
        sectionsHtml,
        headHtml,
        metaTags: recipeMetaTags(adaptedRecipe),
      })
    : renderCatalogPage({
        generatedSource,
        title: adaptedRecipe.title,
        description: adaptedRecipe.description,
        dataPage: adaptedRecipe.dataPage,
        groupLabel: GROUP_LABELS[adaptedRecipe.group] || adaptedRecipe.group,
        heroLede: Object.hasOwn(adaptedRecipe, "heroLede")
          ? adaptedRecipe.heroLede
          : adaptedRecipe.description,
        heroLedeHtml: adaptedRecipe.heroLedeHtml || "",
        metaTags: recipeMetaTags(adaptedRecipe),
        headHtml,
        sectionsHtml,
        tocItems: adaptedRecipe.toc === "auto" ? undefined : adaptedRecipe.toc,
        breadcrumb: Array.isArray(adaptedRecipe.breadcrumb) ? adaptedRecipe.breadcrumb : [],
        hero: adaptedRecipe.hero !== false,
        heroTitleSize: adaptedRecipe.heroTitleSize,
        articleClass: adaptedRecipe.articleClass,
        relationships: adaptedRecipe.relationships,
      });

  await writeText(r(output), html);
  console.error(`[build-catalog-pages] generated ${output}`);
}

// A page states a count as {{count:<name>}}, filled from the contracts at build
// time, so a number in the catalog cannot go stale.
let contractCounts;
async function readContractCounts() {
  const readJson = async (file) => JSON.parse(await fs.readFile(r(file), "utf8"));
  const [{ components }, motion] = await Promise.all([readJson("generated/contracts/components.json"), readJson("generated/contracts/motion.json")]);
  const contracts = Object.values(components).map((entry) => entry.contract);
  const keyboardMaps = contracts.map((contract) => Object.keys(contract.accessibility?.keyboard ?? {}).length).filter(Boolean);
  return {
    "component-contracts": contracts.length,
    "accessibility-schemas": contracts.filter((contract) => contract.accessibility).length,
    "aria-requirements": contracts.reduce((sum, contract) => sum + (contract.accessibility?.["aria-requirements"]?.length ?? 0), 0),
    "keyboard-entries": keyboardMaps.reduce((sum, count) => sum + count, 0),
    "keyboard-components": keyboardMaps.length,
    "motion-intents": Object.keys(motion.intents).length,
  };
}

async function fillContractCounts(html, source) {
  if (!html.includes("{{count:")) return html;
  contractCounts ??= await readContractCounts();
  return html.replace(/\{\{count:([\w-]+)\}\}/g, (match, name) => {
    if (!(name in contractCounts)) throw new Error(`${source}: unknown count ${match}`);
    return String(contractCounts[name]);
  });
}

// The catalog home: src/catalog/pages/home.html with its counts filled from the
// contracts. A component counts when it has a catalog page of its own (a group
// such as Button Group is documented on its member's page); a pattern counts
// when it has a catalog page; a token counts once per $value in the W3C token
// file. The first release in CHANGELOG.md must name every one of those
// components and patterns, so the release notes cannot omit what ships.
async function buildHomePage() {
  const readJson = async (file) => JSON.parse(await fs.readFile(r(file), "utf8"));
  const [{ components }, { patterns }, tokens, pkg, recipes] = await Promise.all([
    readJson("generated/contracts/components.json"),
    readJson("generated/contracts/patterns.json"),
    readJson("generated/contracts/tokens.json"),
    readJson("package.json"),
    readRegistryRecipes(),
  ]);
  const companions = new Set(recipes.filter((recipe) => recipe.catalog?.page === "companion").map((recipe) => recipe.slug));
  const documentedComponents = Object.entries(components)
    .filter(([slug]) => hasCatalogPage(slug) && !companions.has(slug))
    .map(([, entry]) => entry.contract.name);
  const documentedPatterns = Object.entries(patterns)
    .filter(([slug]) => hasCatalogPage(slug))
    .map(([, entry]) => entry.name.replace(/ Pattern$/, ""));
  let tokenCount = 0;
  const countTokens = (node) => {
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith("$") || !value || typeof value !== "object") continue;
      if ("$value" in value) tokenCount += 1;
      else countTokens(value);
    }
  };
  countTokens(tokens);

  const changelog = await fs.readFile(r("CHANGELOG.md"), "utf8");
  const releases = parseChangelog(changelog);
  const first = releases[releases.length - 1];
  const firstText = first.blocks.map((block) => block.text ?? block.items.join(" ")).join(" ");
  const unnamed = [...documentedComponents, ...documentedPatterns].filter((name) => !firstText.includes(name));
  if (unnamed.length) throw new Error(`CHANGELOG.md ${first.version} does not name ${unnamed.join(", ")}.`);

  const template = await fs.readFile(r("src/catalog/pages/home.html"), "utf8");
  const values = {
    components: documentedComponents.length,
    patterns: documentedPatterns.length,
    tokens: tokenCount,
    version: pkg.version,
  };
  const html = template
    .replace(/\{\{(\w+)\}\}/g, (match, key) => {
      if (!(key in values)) throw new Error(`src/catalog/pages/home.html: unknown placeholder ${match}`);
      return String(values[key]);
    })
    .replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n<!-- AUTO-GENERATED from src/catalog/pages/home.html, generated/contracts/*.json, package.json and CHANGELOG.md. Do not edit by hand. -->\n");
  await writeText(r("catalog/index.html"), html);
  console.error(`[build-catalog-pages] generated catalog/index.html (${values.components} components, ${values.patterns} patterns, ${values.tokens} tokens)`);
}

// generated/registry/<slug>.json holds each recipe as build-recipes extracted
// it, plus a _generated stamp and materialised Size Relations. Strip both so
// component pages render from the same recipe objects build-recipes saw.
async function readRegistryRecipes() {
  const dir = r("generated/registry");
  const recipes = [];
  for (const file of (await fs.readdir(dir)).filter((name) => name.endsWith(".json"))) {
    const { _generated, ...recipe } = JSON.parse(await fs.readFile(path.join(dir, file), "utf8"));
    if (recipe.owner !== "pattern" && recipe.sizeRelations?.compositions) {
      const { resolvedCompositions, ...sizeRelations } = recipe.sizeRelations;
      recipe.sizeRelations = sizeRelations;
    }
    recipes.push(recipe);
  }
  // build-recipes orders recipes by source path.
  return recipes.sort((a, b) => (a.source < b.source ? -1 : a.source > b.source ? 1 : 0));
}

// catalog/components/<slug>.html for every component recipe. `--slug` limits
// the pages to that recipe and the family page that lists it, as in
// build-recipes.
async function buildComponentPages(slug = "") {
  const recipes = await readRegistryRecipes();
  await loadCatalogComponentPatternUsage(recipes);
  const selectedRecipes = slug
    ? recipes.filter((recipe) => recipe.slug === slug || (
        recipe.catalog?.page === "family" && recipe.catalog.members.includes(slug)
      ))
    : recipes;
  if (slug && selectedRecipes.length === 0) {
    throw new Error(`No recipe found for slug: ${slug}`);
  }

  for (const recipe of selectedRecipes) {
    if (recipe.owner === "pattern") continue;
    const catalogPagePath = r(`catalog/components/${recipe.slug}.html`);
    // A recipe documented on another component's page (catalog.page
    // "companion") has no page of its own; every link goes to that page. A
    // component that ships only because a documented one needs it
    // (catalog-scope.mjs) has no page either.
    if (recipe.catalog?.page === "companion" || !hasCatalogPage(recipe.slug)) {
      await removeGeneratedHtml(catalogPagePath);
    } else {
      await writeGeneratedHtml(
        catalogPagePath,
        normalizeCatalogTableHosts(
          recipe.slug === "callout"
            ? buildCatalog(recipe)
            : buildGenericCatalog(recipe, recipes, buildPreviewExamples(recipe)),
        ),
      );
      console.error(`[build-catalog-pages] generated catalog/components/${recipe.slug}.html`);
    }
  }
}

function parseOptions(argv) {
  const options = { slug: "" };
  const unknown = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--slug") {
      options.slug = argv[index + 1] ?? "";
      index += 1;
    } else if (arg.startsWith("--slug=")) {
      options.slug = arg.slice("--slug=".length);
    } else {
      unknown.push(arg);
    }
  }
  if (unknown.length) {
    throw new Error(`Unknown option(s): ${unknown.join(", ")}`);
  }
  return options;
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseOptions(argv);
  await buildComponentPages(options.slug);

  const catalogRecipeFiles = await collectCatalogRecipes();
  const patternGuideFiles = await collectPatternGuideFiles();

  for (const recipeFile of catalogRecipeFiles) {
    const recipe = await readRecipe(recipeFile);
    await buildCatalogRecipe(recipe, [
      recipeFile,
      recipe.sections.source,
      recipe.sections.head,
    ].filter(Boolean));
  }

  for (const guideFile of patternGuideFiles) {
    const slug = path.basename(path.dirname(guideFile));
    // An authored page may present a Pattern alongside its component family.
    // Those recipes were built above; never generate a competing guide page.
    if (resolvePatternCatalogRoute(repoRoot, slug).authoredSource) continue;
    if (!hasCatalogPage(slug)) continue;
    const recipe = await patternGuideRecipe({ file: guideFile, repoRoot });
    assertCatalogPageRecipe(recipe, guideFile);
    await buildCatalogRecipe(recipe, [guideFile]);
  }

  await buildHomePage();
  await buildCatalogSearchIndex();
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  main().catch((error) => {
    console.error("[build-catalog-pages] FAILED");
    console.error(error);
    process.exit(1);
  });
}
