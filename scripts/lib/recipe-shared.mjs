// Helpers shared by the recipe build (scripts/build-recipes.mjs) and the
// catalog component page renderer (scripts/catalog/recipe-pages.mjs).

import { promises as fs } from "node:fs";
import path from "node:path";
import { writeAtomicJson } from "./atomic-json-write.mjs";

async function ensureDir(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const CALLOUT_ACTION_STYLES = ["filled", "outlined", "transparent"];
const CALLOUT_DEFAULT_SURFACE = "outlined";
const CALLOUT_DEFAULT_SIZE = "16";

export function calloutSurface(example) {
  return example.props?.surface ?? CALLOUT_DEFAULT_SURFACE;
}

export function calloutSize(example) {
  return example.props?.size ?? CALLOUT_DEFAULT_SIZE;
}

function calloutActionStyle(value) {
  return CALLOUT_ACTION_STYLES.includes(value) ? value : "filled";
}

function calloutActionButtonClasses(value) {
  const style = calloutActionStyle(value);
  if (style === "transparent") {
    return "button--transparent button--14";
  }
  return `button--${style} button--14 button--rectangle`;
}

export function calloutMarkup(example, { customElement = false } = {}) {
  const lines = [];
  const tag = customElement ? "n-callout" : "aside";
  const surface = calloutSurface(example);
  const size = calloutSize(example);
  const messageTone = example.messageTone ?? "note";
  const appearance = example.props?.appearance ?? "neutral";
  const toneText = String(example.props?.toneText) === "true";
  // Written only when an example names a radius; omitted keeps the default 16.
  const radius = example.props?.borderRadius;
  const radiusAttr = radius == null ? "" : ` ${customElement ? "border-radius" : "data-radius"}="${escapeHtml(radius)}"`;
  const attrs = customElement
    ? `appearance="${escapeHtml(appearance)}" message-tone="${escapeHtml(messageTone)}" surface="${escapeHtml(
        surface
      )}"${radiusAttr} size="${escapeHtml(size)}"${toneText ? " tone-text" : ""} role="${example.role}"`
    : `class="callout callout--${escapeHtml(messageTone)}" data-container-surface="${escapeHtml(
        surface
      )}" data-surface data-appearance="${escapeHtml(appearance)}"${radiusAttr} data-size="${escapeHtml(size)}"${toneText ? " data-tone-text" : ""} role="${example.role}"`;
  lines.push(`<${tag} ${attrs}>`);
  if (example.icon) {
    const slot = customElement ? ' slot="icon"' : "";
    lines.push(
      `  <span${slot} class="callout__icon icon" aria-hidden="true">${escapeHtml(
        example.icon
      )}</span>`
    );
  }
  if (example.heading) {
    const slot = customElement ? ' slot="heading"' : "";
    lines.push(
      `  <h3${slot} class="callout__title">${escapeHtml(
        example.heading
      )}</h3>`
    );
  }
  if (example.description) {
    const slot = customElement ? ' slot="description"' : "";
    lines.push(
      `  <p${slot} class="callout__description">${escapeHtml(
        example.description
      )}</p>`
    );
  }
  if (example.metaText || example.metaHtml) {
    const slot = customElement ? ' slot="meta"' : "";
    const metaContent = example.metaHtml ?? escapeHtml(example.metaText);
    lines.push(`  <span${slot} class="callout__meta">${metaContent}</span>`);
  }
  if (example.actionText) {
    const slot = customElement ? ' slot="action"' : "";
    lines.push(
      `  <button${slot} class="button ${calloutActionButtonClasses(
        example.actionStyle
      )} callout__action" type="button"><span class="button__label">${escapeHtml(
        example.actionText
      )}</span></button>`
    );
  }
  lines.push(`</${tag}>`);
  return lines.join("\n");
}

export function propDefinitions(recipe) {
  const props = [...(recipe.props ?? [])];
  if (
    !props.length &&
    recipe.variants &&
    typeof recipe.variants === "object" &&
    !Array.isArray(recipe.variants)
  ) {
    for (const [axis, values] of Object.entries(recipe.variants)) {
      if (props.some((prop) => prop.name === axis)) continue;
      const fallback = recipe.defaults?.[axis] ?? values[0];
      if (!fallback) continue;
      props.push({
        name: axis,
        type: values,
        default: fallback,
      });
    }
  }
  return props.map((prop) => prop.name === "slots" && recipe.contentSlots
    ? { ...prop, contentSlots: recipe.contentSlots }
    : prop);
}

export function scopeName(value) {
  return (
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "instance"
  );
}

export function scopeMarkupIds(markup, scope) {
  if (!scope) return markup;
  const ids = [
    ...new Set(
      [...String(markup).matchAll(/(?:^|\s)id="([^"]+)"/g)].map((match) => match[1])
    ),
  ];
  if (ids.length === 0) return markup;

  let scoped = String(markup);
  const suffix = scopeName(scope);
  for (const id of ids.sort((a, b) => b.length - a.length)) {
    const nextId = `${id}--${suffix}`;
    const idPattern = escapeRegExp(id);
    scoped = scoped.replace(
      new RegExp(`(^|\\s)id="${idPattern}"`, "gm"),
      `$1id="${nextId}"`
    );
    scoped = scoped.replace(
      new RegExp(`\\bhref="#${idPattern}"`, "g"),
      `href="#${nextId}"`
    );
    scoped = scoped.replace(
      new RegExp(`\\bfor="${idPattern}"`, "g"),
      `for="${nextId}"`
    );
    scoped = scoped.replace(
      new RegExp(`getElementById\\('${idPattern}'\\)`, "g"),
      `getElementById('${nextId}')`
    );
    scoped = scoped.replace(
      new RegExp(`getElementById\\("${idPattern}"\\)`, "g"),
      `getElementById("${nextId}")`
    );
    for (const attr of [
      "aria-controls",
      "aria-describedby",
      "aria-details",
      "aria-labelledby",
      "popovertarget",
      "commandfor",
      "scroll-target",
      // After aria-controls, whose scoped value no longer matches: Tabs and
      // Pane Trigger name their panel with controls.
      "controls",
      // After aria-details, for the same reason: Range Mark names the element
      // that explains it with details.
      "details",
    ]) {
      scoped = scoped.replace(
        new RegExp(`\\b${attr}="([^"]*)"`, "g"),
        (match, value) => {
          const values = value
            .split(/\s+/)
            .map((part) => (part === id ? nextId : part));
          return `${attr}="${values.join(" ")}"`;
        }
      );
    }
  }
  return scoped;
}

export function genericMarkup(example, { customElement = false, scopeIds = "" } = {}) {
  const useCustomElement =
    customElement || example.previewCustomElement === true;
  const markup = useCustomElement
    ? example.webComponentHtml ??
      example.html ??
      calloutMarkup(example, { customElement: useCustomElement })
    : example.html ??
      example.webComponentHtml ??
      calloutMarkup(example, { customElement });
  return scopeIds ? scopeMarkupIds(markup, scopeIds) : markup;
}

export function kebabAttrName(name) {
  return String(name)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}

// Convert a kebab event name to PascalCase (switch-change → SwitchChange).
export function pascalCaseFromKebab(kebab) {
  return String(kebab)
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

export async function writeText(file, text, { atomicJson = false } = {}) {
  await ensureDir(file);
  const normalized = String(text)
    .replace(/[ \t]+$/gm, "")
    .replace(/\n*$/, "\n");
  if (atomicJson) await writeAtomicJson(file, normalized);
  else await fs.writeFile(file, normalized);
}
