import { CONTENT_BLOCK_KINDS, CONTENT_BLOCK_HEADING_SIZES, CONTENT_BLOCK_ILLUSTRATED_LIST_SPLITS, CONTENT_BLOCK_DIM_SIBLINGS } from "../../src/patterns/content-blocks/content-blocks.mjs";
import { CONTENT_LAYOUT_BLOCK_KINDS } from "../../src/patterns/content-layout/content-layout.mjs";
import {
  CONTENT_BLOCK_CHOICES,
  contentBlockChoices,
  CONTENT_BLOCK_GROUP_NOTES,
} from "../../src/catalog/pages/patterns/content-block-configuration.mjs";

const enumSources = {
  "content-block-kinds": CONTENT_BLOCK_KINDS,
  "content-layout-kinds": CONTENT_LAYOUT_BLOCK_KINDS,
  "content-heading-sizes": CONTENT_BLOCK_HEADING_SIZES,
  "content-illustrated-list-splits": CONTENT_BLOCK_ILLUSTRATED_LIST_SPLITS,
  "content-dim-siblings": CONTENT_BLOCK_DIM_SIBLINGS,
};

/** Resolve authored enum references from the public runtime's canonical registry. */
export function resolveContentBlockGuide(guide) {
  if (!guide.props?.some(prop => prop.valuesFrom)) return guide;
  return {
    ...guide,
    props: (guide.props ?? []).map(prop => {
      if (!prop.valuesFrom) return prop;
      const values = enumSources[prop.valuesFrom];
      if (!values) throw new Error(`Unknown pattern enum source: ${prop.valuesFrom}`);
      const { valuesFrom, ...metadata } = prop;
      return {
        ...metadata,
        type: [...values],
        valueLabels: Object.fromEntries(values.map(value => [value, value])),
      };
    }),
  };
}

/** Catalogs curate examples; every document-kind choice must exist in the registry. */
export function resolveContentBlockControls(recipe) {
  if (!["content-blocks", "content-layout"].includes(recipe.slug)) return recipe;
  const kinds = recipe.slug === "content-layout" ? CONTENT_LAYOUT_BLOCK_KINDS : CONTENT_BLOCK_KINDS;
  return {
    ...recipe,
    preview: {
      ...recipe.preview,
      controls: (recipe.preview?.controls ?? []).map(control => {
        if (!["kind", "content"].includes(control.name)) return {
          ...control,
          label: control.name,
          ...(control.name === "size" && recipe.slug === "content-layout"
            ? { infoNote: "Sets the body-size scale used by native text and participating child components." }
            : {}),
          ...(control.name === "borderRadius" && recipe.slug === "content-layout"
            ? { infoNote: "The layout's one corner radius, with no default: Media, Card, Callout, Table and Diagram inside paint it in place of their own. The Playground starts at 16, each block's own radius, so the opening preview looks like a layout without one." }
            : {}),
        };
        const values = (control.options ?? []).map(option => option.value);
        for (const value of values) {
          if (!kinds.includes(value)) throw new Error(`${recipe.slug}: unknown content kind ${value}`);
        }
        const isContentLayout = recipe.slug === "content-layout";
        const hasHeader = isContentLayout && kinds.includes("header");
        const choices = isContentLayout
          ? CONTENT_BLOCK_CHOICES.filter(choice => kinds.includes(choice.value))
          : contentBlockChoices(values);
        const defaultValues = isContentLayout
          ? [...(hasHeader ? ["header"] : []), ...choices.map(choice => choice.value)]
          : control.default;
        return {
          ...control,
          label: control.name,
          labelHref: isContentLayout ? "content-blocks.html" : undefined,
          optionLayout: "horizontal",
          default: defaultValues,
          infoNote: isContentLayout
            ? "Choose which header and content blocks appear in the preview. Content Layout controls their order, width, and outer rhythm."
            : "Choose one block to explore. Combine blocks in Content Layout.",
          groupNotes: {
            ...(hasHeader ? { Header: "The page header uses the existing Text Composition anatomy." } : {}),
            ...Object.fromEntries([...new Set(choices.map(option => option.group))]
              .map(group => [group, CONTENT_BLOCK_GROUP_NOTES[group]])),
          },
          options: [
            ...(hasHeader ? [{ value: "header", label: "header", group: "Header" }] : []),
            ...choices,
          ],
        };
      }),
    },
  };
}
