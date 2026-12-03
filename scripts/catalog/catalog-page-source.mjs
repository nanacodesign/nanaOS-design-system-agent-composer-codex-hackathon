import {
  enrichDocumentRecipe,
  validateDocumentRecipe,
} from "./document-adapter.mjs";
import {
  enrichFoundationRecipe,
  validateFoundationRecipe,
} from "./foundation-adapter.mjs";
import { enrichPatternRecipe } from "./pattern-adapter.mjs";
import { renderSemanticColorCatalog } from "./semantic-color-catalog.mjs";
import { renderPrimitiveColorCatalog } from "./primitive-color-catalog.mjs";
import { renderSemanticTypographyCatalog } from "./semantic-typography-catalog.mjs";

/**
 * Resolve one authored Catalog Page Recipe into the exact model consumed by
 * both generation and verification.
 *
 * Keeping adapter order and validation here prevents the builder and verifier
 * from developing parallel interpretations of the same source.
 */
export async function resolveCatalogPageSource(
  recipe,
  { sectionsHtml = "", repoRoot },
) {
  if (recipe.kind === "foundation" && recipe.slug === "color-semantics") {
    sectionsHtml = await renderSemanticColorCatalog(sectionsHtml, { repoRoot });
  }
  if (recipe.kind === "foundation" && recipe.slug === "color-primitives") {
    sectionsHtml = await renderPrimitiveColorCatalog(sectionsHtml, { repoRoot });
  }
  if (recipe.kind === "foundation" && recipe.slug === "typography") {
    sectionsHtml = renderSemanticTypographyCatalog(sectionsHtml, { repoRoot });
  }
  let resolvedRecipe = enrichFoundationRecipe(recipe, {
    sectionsHtml,
    repoRoot,
  });
  let resolvedSectionsHtml = sectionsHtml;

  ({ recipe: resolvedRecipe, sectionsHtml: resolvedSectionsHtml } =
    await enrichPatternRecipe(resolvedRecipe, {
      sectionsHtml: resolvedSectionsHtml,
      repoRoot,
    }));
  resolvedRecipe = enrichDocumentRecipe(resolvedRecipe);

  return {
    recipe: resolvedRecipe,
    sectionsHtml: resolvedSectionsHtml,
    errors: [
      ...validateFoundationRecipe(resolvedRecipe, {
        sectionsHtml: resolvedSectionsHtml,
        repoRoot,
      }),
      ...validateDocumentRecipe(resolvedRecipe, {
        sectionsHtml: resolvedSectionsHtml,
      }),
    ],
  };
}
