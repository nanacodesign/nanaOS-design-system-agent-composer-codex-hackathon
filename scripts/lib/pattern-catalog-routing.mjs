import { readFileSync } from "node:fs";
import path from "node:path";

const CATALOG_METADATA_GROUPS = ["components", "patterns", "foundations"];

/**
 * A Pattern's architecture layer is independent of its catalog family. Use
 * its authored page recipe when present; otherwise retain the guide route.
 */
export function resolvePatternCatalogRoute(root, slug) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`Invalid Pattern catalog slug: ${String(slug)}`);
  }
  for (const group of CATALOG_METADATA_GROUPS) {
    const authoredSource = `src/catalog/pages/${group}/${slug}.catalog.json`;
    let recipe;
    try {
      recipe = JSON.parse(readFileSync(path.join(root, authoredSource), "utf8"));
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    if (recipe.slug !== slug) throw new Error(`Catalog metadata slug mismatch: ${authoredSource}`);
    const source = typeof recipe.output === "string" ? recipe.output.replaceAll("\\", "/") : "";
    if (!/^catalog\/(?:components|patterns|foundations)\/[a-z0-9][a-z0-9-]*\.html$/.test(source)) {
      throw new Error(`Catalog metadata for ${slug} must declare an HTML output within its catalog family: ${recipe.output}`);
    }
    return { source, url: `/${source.slice("catalog/".length)}`, authoredSource };
  }
  return { source: `catalog/patterns/${slug}.html`, url: `/patterns/${slug}.html`, authoredSource: null };
}
