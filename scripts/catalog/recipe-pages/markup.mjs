// Markup helpers shared by the component page renderer modules.

import {
  createTextCompositionRecordFromAddress,
  parseTextCompositionAddress,
  renderTextComposition,
} from "../../../src/patterns/text-composition/text-composition.mjs";
import { escapeHtml } from "../../lib/recipe-shared.mjs";
import { mapLinesOutsideRawText } from "../page-renderer.mjs";

export function escapeCodeSurfaceText(value) {
  return escapeHtml(value)
    .replaceAll("&amp;#10;", "&#10;")
    .replaceAll("&amp;#xA;", "&#xA;");
}

export function textCompositionFlag(address, prefix = "textComposition") {
  return `${prefix}${String(address)
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => `${part[0].toUpperCase()}${part.slice(1)}`)
    .join("")}`;
}

export function isTextCompositionAddress(value) {
  if (typeof value !== "string" || value.trim() === "") return false;
  try {
    parseTextCompositionAddress(value);
    return true;
  } catch {
    return false;
  }
}

function compositionCopyForRole(role, index, { title = "Title", body = "Body", label = "Label", tag = "Meta" } = {}) {
  if (role === "body" || role === "mono") return body;
  if (role === "label") return label;
  if (role === "tag") return tag;
  if (role === "avatar") return title.slice(0, 1) || "A";
  if (role === "icon") return "info";
  return index === 0 ? title : body;
}

export function renderAddressCompositionMarkup(
  address,
  {
    title = "Title",
    body = "Body",
    label = "Label",
    tag = "Meta",
  } = {}
) {
  if (!isTextCompositionAddress(address)) {
    throw new Error(`Recipe template requires a concrete Text Composition address: ${address}`);
  }

  const record = createTextCompositionRecordFromAddress(address, {
    name: address,
    category: "mixed",
  });
  const copy = Object.fromEntries(record.slots.map((slot, index) => [
    slot.contentKey,
    compositionCopyForRole(slot.role, index, { title, body, label, tag }),
  ]));
  return renderTextComposition({ ...record, copy }).html;
}

export function compositionHeadingMarkup(address, { title, body, titleId } = {}) {
  const markup = renderAddressCompositionMarkup(address, { title, body });
  if (!titleId) return markup;
  return markup.replace(
    'data-composition-role="headline" data-composition-slot="headline"',
    `id="${escapeHtml(titleId)}" data-composition-role="headline" data-composition-slot="headline" role="heading" aria-level="3"`,
  );
}

export function indent(text, spaces) {
  const prefix = " ".repeat(spaces);
  return mapLinesOutsideRawText(text, (line) => (line ? `${prefix}${line}` : line));
}

// Props the Playground's content-slots control sets for the specimen, so they
// get no control, template attribute or prompt entry of their own.
export function isContentSlotDrivenProp(recipe, prop) {
  if (!recipe.contentSlots) return false;
  const names = {
    button: ["icon"],
    tabs: ["icon"],
    input: ["showLabel", "endMark"],
  };
  return (names[recipe.slug] ?? []).includes(prop.name);
}
