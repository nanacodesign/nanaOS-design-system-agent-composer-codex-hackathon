import { assertCatalogPageRecipe } from "./catalog-page-recipe-schema.mjs";
import { renderCatalogPage } from "./page-renderer.mjs";

const REFERENCE_PAGE_GROUPS = {
  component: {
    group: "components",
    label: "Components",
  },
  pattern: {
    group: "patterns",
    label: "Patterns",
  },
};

function defaultMetaTags(recipe) {
  if (Array.isArray(recipe.metaTags) && recipe.metaTags.length > 0) {
    return recipe.metaTags;
  }

  return [
    recipe.updated ? `updated: ${recipe.updated}` : "",
    recipe.dataPage ? `id: ${recipe.dataPage}` : "",
    ...(Array.isArray(recipe.source) ? recipe.source : []),
  ].filter(Boolean);
}

/**
 * Render the shared Component / Pattern reference-page family.
 *
 * Domain sources may still need adaptation before they reach this boundary,
 * but page validation, shell data, eager rendering, and presentation all have
 * one owner here. Foundations intentionally remain on the general document
 * page path until their page contract is reconsidered.
 */
export function renderReferenceCatalogPage({
  recipe,
  generatedSource = recipe?.source,
  sectionsHtml = recipe?.sections?.html ?? "",
  headHtml = "",
  bodyEndHtml = "",
  metaTags = defaultMetaTags(recipe),
}) {
  assertCatalogPageRecipe(
    recipe,
    Array.isArray(generatedSource)
      ? generatedSource[0] ?? "Reference Catalog Page Recipe"
      : generatedSource ?? "Reference Catalog Page Recipe",
  );

  const family = REFERENCE_PAGE_GROUPS[recipe.kind];
  if (!family) {
    throw new Error(
      `Reference catalog pages must be a component or pattern; received ${recipe.kind}.`,
    );
  }
  if (recipe.group !== family.group) {
    throw new Error(
      `${recipe.title} must use group "${family.group}" for kind "${recipe.kind}".`,
    );
  }
  if (!recipe.slug || !recipe.dataPage) {
    throw new Error(
      `${recipe.title} reference page must declare slug and dataPage.`,
    );
  }

  return renderCatalogPage({
    generatedSource,
    title: recipe.title,
    description: recipe.description,
    dataPage: recipe.dataPage,
    groupLabel: family.label,
    pageFamily: "reference",
    heroLede: recipe.heroLede || recipe.description,
    heroLedeHtml: recipe.heroLedeHtml || "",
    metaTags,
    headHtml,
    sectionsHtml,
    tocItems: recipe.toc === "auto" ? undefined : recipe.toc,
    bodyEndHtml,
    breadcrumb: Array.isArray(recipe.breadcrumb) ? recipe.breadcrumb : [],
    heroLink: recipe.heroLink,
    hero: recipe.hero !== false,
    articleClass: recipe.articleClass,
    relationships: recipe.relationships,
  });
}
