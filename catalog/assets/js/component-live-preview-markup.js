/** Catalog-only demo wiring never belongs in the user's component handoff. */
export function stripComponentLivePreviewMetadata(markup) {
  if (typeof markup !== "string") return markup;
  return markup.replace(
    /\s+data-live-preview-(?:action|target|options|delay|value-texts|search)(?=\s|=|\/?>)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi,
    "",
  );
}
