// The second Field Set repeats the selected example under its own legend and
// control names. Field Set Group adds layout only; it never adds another
// legend or description above the Field Sets.
const SECOND_FIELD_SET_LEGENDS = new Map([
  ["Account details", "Contact details"],
  ["Email updates", "Push updates"],
  ["Push notifications", "Email notifications"],
  ["Project emails", "Team emails"],
  ["Web app environments", "API environments"],
  ["Editor preferences", "Reading preferences"],
]);
const FIELD_SET_GROUPS = [
  { name: "account", legend: legend => legend },
  { name: "contact", legend: legend => SECOND_FIELD_SET_LEGENDS.get(legend) ?? legend },
];

/** Compose existing Field Sets into a copyable, consumer-owned layout example. */
export function fieldSetGroupPlaygroundTemplate(fieldSetStage, gaps) {
  const fieldSets = FIELD_SET_GROUPS.map(({ legend, name }) =>
    fieldSetStage
      .replace(/(<n-field-set legend=")([^"]+)(")/gu, (_, open, value, close) => `${open}${legend(value)}${close}`)
      .replace(/\bname="([^"]+)"/gu, (_, value) => {
        const fieldName = value.replace(/^set-/u, "");
        return `name="${name}-${fieldName}"`;
      }),
  );
  const gapStyles = gaps
    .map(gap => `{{#gap${gap}}} style="display:grid;gap:var(--spacing-${Number(gap) * 2})"{{/gap${gap}}}`)
    .join("");

  return `<div class="configuration__field-set-group" data-field-gap="{{gap}}"${gapStyles}>
${fieldSets.join("\n")}
</div>`;
}
