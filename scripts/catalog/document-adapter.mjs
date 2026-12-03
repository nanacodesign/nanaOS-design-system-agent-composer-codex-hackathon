import { pageSections } from "./page-renderer.mjs";

const RULE_FOUNDATION_RELATIONSHIPS = {
  "color-scheme": ["accessibility", "color"],
  contrast: ["accessibility", "color", "typography"],
  "focus-visible": ["accessibility", "interaction"],
  "reduced-motion": ["accessibility", "motion-semantics"],
  "target-size": ["accessibility", "interaction"],
};

function titleFromSlug(slug) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function sectionIds(sectionsHtml) {
  return new Set(pageSections(sectionsHtml).map((section) => section.id).filter(Boolean));
}

function hasDocSection(sectionsHtml) {
  return pageSections(sectionsHtml).length > 0;
}

export function enrichDocumentRecipe(recipe) {
  if (recipe.kind !== "rule") return recipe;
  const relatedFoundations = (RULE_FOUNDATION_RELATIONSHIPS[recipe.slug] ?? [])
    .map((slug) => ({
      label: titleFromSlug(slug),
      href: `../foundations/${slug}.html`,
    }));

  return {
    ...recipe,
    relationships: [
      ...(Array.isArray(recipe.relationships) ? recipe.relationships : []),
      {
        label: "Related foundations",
        items: relatedFoundations,
      },
    ],
  };
}

export function validateDocumentRecipe(recipe, { sectionsHtml }) {
  if (recipe.kind !== "rule" && recipe.kind !== "about") return [];
  const errors = [];
  const ids = sectionIds(sectionsHtml);

  if (recipe.preview !== null) {
    errors.push(`${recipe.kind} pages are document pages and must use preview: null.`);
  }

  for (const source of recipe.source ?? []) {
    if (/^catalog\/(about|rules)\/.*\.html$/.test(source)) {
      errors.push(`${recipe.kind} source must point at canonical content, not generated catalog HTML: ${source}`);
    }
  }

  if (!hasDocSection(sectionsHtml)) {
    errors.push(`${recipe.kind} pages must provide at least one .content-layout__section.`);
  }

  if (recipe.kind === "rule") {
    const required = ["overview", "requirements", "source", "checks"];
    for (const id of required) {
      if (!ids.has(id)) errors.push(`rule pages must include #${id}.`);
    }
    if (!recipe.source.some((source) => /^src\/rules\/_.*\.rules\.scss$/.test(source))) {
      errors.push("rule pages must source a src/rules/_*.rules.scss file.");
    }
  }

  return errors;
}
