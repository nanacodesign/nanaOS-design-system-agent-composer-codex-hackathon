import { promises as fs } from "node:fs";
import path from "node:path";
import { escapeHtml, escapePreText, mapLinesOutsideRawText, pageSections } from "./page-renderer.mjs";
import { componentCatalogHref, patternCatalogHref } from "../lib/component-api-routing.mjs";
import { resolveContentBlockGuide, resolveContentBlockControls } from "../lib/content-block-metadata.mjs";
import {
  renderConfigurationBoolean,
  renderConfigurationChoice,
  renderConfigurationField,
  renderConfigurationFieldSet,
} from "../../src/patterns/configuration/configuration.mjs";
import {
  renderPlaygroundOutput,
  renderPlaygroundPattern,
  renderPlaygroundPropGroups,
} from "../../src/patterns/playground/playground.mjs";
import { patternCatalogPlaygrounds } from "../../src/patterns/pattern-catalog-playgrounds.mjs";
import {
  semanticTokenSet,
  typographyStyleSet,
  validateRecipeSizeRelationSemantics,
} from "../audit-size-relations.mjs";

const PATTERN_CATALOG_PLAYGROUNDS_SOURCE = "src/patterns/pattern-catalog-playgrounds.mjs";

const SIZE_RELATION_KINDS = new Set([
  "semantic-token",
  "typography-style",
  "component-size",
]);
const SIZE_RELATION_PROGRESSIONS = new Set(["strict", "nondecreasing"]);
const FORMULA_RE = /\bcalc\s*\(|\bvar\s*\(|(?:^|\s)[+*/](?:\s|$)|(?:^|\s)-\s*\d/iu;
const HARD_CODED_LENGTH_RE = /^-?\d+(?:\.\d+)?(?:px|rem|em|ex|ch|vh|vw|vmin|vmax|%|pt|pc|in|cm|mm)$/iu;

let semanticTokensPromise;
let typographyStylesPromise;

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function sizeRelationError(source, path, message) {
  return `${source}: sizeRelations.${path} ${message}`;
}

function exactKeys(actual, expected) {
  const expectedSet = new Set(expected.map(String));
  const actualKeys = Object.keys(actual ?? {});
  return actualKeys.length === expectedSet.size
    && actualKeys.every((key) => expectedSet.has(String(key)));
}

function hasFormulaOrLength(value) {
  const normalized = String(value).trim();
  return (
    FORMULA_RE.test(normalized) ||
    HARD_CODED_LENGTH_RE.test(normalized) ||
    normalized.startsWith("--size-")
  );
}

function relationFamilyTarget(family) {
  const match = String(family ?? "").trim().match(
    /^([a-z0-9]+(?:-[a-z0-9]+)*)\.([A-Za-z_$][\w$-]*)$/,
  );
  return match ? { component: match[1], prop: match[2] } : null;
}

async function readComponentRegistry(repoRoot, component, cache) {
  const key = String(component);
  if (cache.has(key)) return cache.get(key);
  const file = path.join(repoRoot, "generated", "registry", `${key}.json`);
  try {
    const registry = JSON.parse(await fs.readFile(file, "utf8"));
    cache.set(key, registry);
    return registry;
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
}

async function patternSemanticValidationSets() {
  semanticTokensPromise ??= semanticTokenSet();
  typographyStylesPromise ??= typographyStyleSet();
  return Promise.all([semanticTokensPromise, typographyStylesPromise]);
}

/**
 * Validate a Pattern guide's opted-in Size Relations metadata.
 *
 * This intentionally lives beside the Pattern adapter while the recipe-side
 * capability is being introduced. The returned diagnostics are reusable by
 * the catalog builder, focused tests, and the eventual shared audit.
 */
export async function validatePatternSizeRelations(
  guide,
  { repoRoot = process.cwd(), source = "Pattern guide" } = {},
) {
  const metadata = guide?.sizeRelations;
  if (metadata === undefined) return [];

  const errors = [];
  if (!isPlainObject(metadata)) {
    return [sizeRelationError(source, "", "must be an object.")];
  }

  const axis = String(metadata.axis ?? "").trim();
  if (!axis) errors.push(sizeRelationError(source, "axis", "must be a non-empty string."));

  const props = Array.isArray(guide?.props) ? guide.props : [];
  const prop = props.find((candidate) => candidate?.name === axis);
  if (!prop) {
    errors.push(sizeRelationError(source, "axis", `must match an entry in guide.props (received ${axis || "empty"}).`));
  }

  const publicValues = Array.isArray(prop?.type) ? prop.type.map(String) : [];
  if (!Array.isArray(prop?.type) || publicValues.length < 2) {
    errors.push(sizeRelationError(source, "axis", "must match a guide prop with at least two enum values."));
  }
  const defaultValue = prop?.default ?? guide?.defaults?.[axis];
  if (defaultValue === undefined || !publicValues.includes(String(defaultValue))) {
    errors.push(sizeRelationError(source, "default", "must be declared on the matching guide prop and belong to its values."));
  }
  if (metadata.invariants !== undefined) {
    if (!isPlainObject(metadata.invariants)) {
      errors.push(sizeRelationError(source, "invariants", "must be an object when present."));
    } else {
      for (const [key, value] of Object.entries(metadata.invariants)) {
        if (!isNonEmptyString(key) || !isNonEmptyString(value)) {
          errors.push(sizeRelationError(source, "invariants." + key, "must map a non-empty name to a non-empty contractual value."));
        } else if (hasFormulaOrLength(value)) {
          errors.push(sizeRelationError(source, `invariants.${key}`, "must use an explicit semantic reference, not a formula, var(), hardcoded length, or primitive token."));
        }
      }
    }
  }

  if (!isNonEmptyString(metadata.anchor)) {
    errors.push(sizeRelationError(source, "anchor", "must name a relation."));
  }
  if (!isPlainObject(metadata.relations) || Object.keys(metadata.relations).length === 0) {
    errors.push(sizeRelationError(source, "relations", "must be a non-empty object."));
    return errors;
  }
  if (!Object.prototype.hasOwnProperty.call(metadata.relations, metadata.anchor)) {
    errors.push(sizeRelationError(source, "anchor", `must match a relation key (received ${metadata.anchor || "empty"}).`));
  }

  const publicPropNames = new Set(props.map((candidate) => String(candidate?.name ?? "")));
  const registryCache = new Map();
  for (const [relationName, relation] of Object.entries(metadata.relations)) {
    const relationPath = `relations.${relationName}`;
    if (publicPropNames.has(relationName)) {
      errors.push(sizeRelationError(source, relationPath, "must not reuse a public prop name; relation names are metadata only."));
    }
    if (!isPlainObject(relation)) {
      errors.push(sizeRelationError(source, relationPath, "must be an object."));
      continue;
    }
    if (!SIZE_RELATION_KINDS.has(relation.kind)) {
      errors.push(sizeRelationError(source, `${relationPath}.kind`, `must be one of ${[...SIZE_RELATION_KINDS].join(", ")}.`));
    }
    if (!isNonEmptyString(relation.family)) {
      errors.push(sizeRelationError(source, `${relationPath}.family`, "must be a non-empty string."));
    }
    if (!SIZE_RELATION_PROGRESSIONS.has(relation.progression)) {
      errors.push(sizeRelationError(source, `${relationPath}.progression`, "must be strict or nondecreasing."));
    }
    if (!isPlainObject(relation.values) || Object.keys(relation.values).length === 0) {
      errors.push(sizeRelationError(source, `${relationPath}.values`, "must be a non-empty object."));
      continue;
    }
    if (!exactKeys(relation.values, publicValues)) {
      errors.push(sizeRelationError(source, `${relationPath}.values`, `must cover exactly [${publicValues.join(", ")}].`));
    }

    const relationValues = Object.values(relation.values);
    for (const [valueKey, value] of Object.entries(relation.values)) {
      if (!isNonEmptyString(value)) {
        errors.push(sizeRelationError(source, `${relationPath}.values.${valueKey}`, "must be a non-empty string."));
      } else if (hasFormulaOrLength(value)) {
        errors.push(sizeRelationError(source, `${relationPath}.values.${valueKey}`, "must use an explicit semantic reference, not a formula, var(), hardcoded length, or primitive token."));
      }
    }

    const repeated = new Set(relationValues.map(String)).size < relationValues.length;
    if (repeated && relation.progression === "strict") {
      errors.push(sizeRelationError(source, `${relationPath}.progression`, "cannot be strict when a size step repeats a value."));
    }
    if (repeated && !isNonEmptyString(relation.note)) {
      errors.push(sizeRelationError(source, `${relationPath}.note`, "is required when a relation deliberately repeats a value."));
    }

    if (relation.kind === "component-size") {
      const target = relationFamilyTarget(relation.family);
      if (!target) {
        errors.push(sizeRelationError(source, `${relationPath}.family`, "must use <component-slug>.<public-prop> syntax for component-size forwarding."));
        continue;
      }
      if (target.prop !== "size") {
        errors.push(sizeRelationError(source, `${relationPath}.family`, "must target the child component's public size prop."));
      }
      const registry = await readComponentRegistry(repoRoot, target.component, registryCache);
      if (!registry) {
        errors.push(sizeRelationError(source, `${relationPath}.family`, `references unknown component ${target.component}.`));
        continue;
      }
      const targetProp = (registry.props ?? []).find((candidate) => candidate?.name === target.prop);
      const supportedValues = Array.isArray(registry.variants?.[target.prop])
        ? registry.variants[target.prop].map(String)
        : Array.isArray(targetProp?.type)
          ? targetProp.type.map(String)
          : [];
      if (!targetProp) {
        errors.push(sizeRelationError(source, relationPath + ".family", "references " + target.component + "." + target.prop + ", which is not a public registry prop."));
      } else if (supportedValues.length === 0) {
        errors.push(sizeRelationError(source, relationPath + ".family", "references " + target.component + "." + target.prop + ", but the registry exposes no supported enum values."));
     }
      for (const [valueKey, value] of Object.entries(relation.values)) {
        if (supportedValues.length > 0 && !supportedValues.includes(String(value))) {
          errors.push(sizeRelationError(source, `${relationPath}.values.${valueKey}`, `must be a supported ${target.component}.${target.prop} value (received ${value}).`));
        }
      }
    }
  }

  const [semanticTokens, typographyStyles] = await patternSemanticValidationSets();
  const variants = isPlainObject(guide?.variants) ? { ...guide.variants } : {};
  variants[axis] = publicValues;
  const defaults = isPlainObject(guide?.defaults) ? { ...guide.defaults } : {};
  if (defaultValue !== undefined) defaults[axis] = defaultValue;
  const semanticIssues = validateRecipeSizeRelationSemantics(
    {
      ...guide,
      props,
      variants,
      defaults,
    },
    metadata,
    {
      semanticTokens,
      typographyStyles,
      recipes: registryCache,
    },
  );
  errors.push(...semanticIssues.map((issue) => `${source}: ${issue}`));

  return errors;
}

export async function assertPatternSizeRelations(guide, options = {}) {
  const errors = await validatePatternSizeRelations(guide, options);
  if (errors.length > 0) {
    throw new Error(`Invalid Pattern Size Relations:\n${errors.map((error) => `  - ${error}`).join("\n")}`);
  }
}

function titleFromSlug(slug) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function sentence(value, fallback) {
  const text = String(value ?? "").trim();
  return text || fallback;
}

function renderHeadingBodyComposition({ headline, body, headlineId = "" }) {
  const id = headlineId ? ` id="${escapeHtml(headlineId)}"` : "";
  const headingRole = headlineId ? ' role="heading" aria-level="3"' : ' role="heading" aria-level="3"';
  return `<div class="typography-composition" data-gap="16" data-composition-id="g16/headline:16/body:16:dim1">
  <strong${id} class="typography-headline-16" data-composition-role="headline" data-composition-slot="headline"${headingRole}>${escapeHtml(headline)}</strong>
  <span class="typography-body-16" data-composition-role="body" data-composition-slot="body">${escapeHtml(body)}</span>
</div>`;
}

function jsonBlock(value) {
  return `<pre class="doc-code__panel" tabindex="0"><code>${escapePreText(JSON.stringify(value, null, 2))}</code></pre>`;
}

async function pathExists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

function docSectionBlocks(html = "") {
  const sections = pageSections(html);

  return sections.map((section, index) => ({
    id: section.id,
    html: String(html).slice(section.index, sections[index + 1]?.index ?? String(html).length).trim(),
  }));
}

function docSectionById(html, id) {
  return docSectionBlocks(html).find((section) => section.id === id)?.html ?? "";
}

function withoutDocSections(html, ids) {
  const source = String(html ?? "");
  const blocks = docSectionBlocks(source);
  if (blocks.length === 0) return source;

  const firstIndex = source.indexOf(blocks[0].html);
  return [
    firstIndex > 0 ? source.slice(0, firstIndex).trim() : "",
    ...blocks.filter((block) => !ids.has(block.id)).map((block) => block.html),
  ].filter(Boolean).join("\n\n");
}

function fallbackPreviewParts(sectionHtml) {
  if (!sectionHtml) return { intent: "", visual: "", templates: "" };
  const intentMatch = sectionHtml.match(/<p\b[^>]*\bclass="[^"]*\bcontent-layout__intent\b[^"]*"[^>]*>[\s\S]*?<\/p>/);
  const intent = intentMatch?.[0]
    ?.replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim() ?? "";
  const templates = [...sectionHtml.matchAll(/<script\b[^>]*\btype="text\/plain"[^>]*\bdata-format="[^"]+"[^>]*>[\s\S]*?<\/script>/g)]
    .map((match) => match[0])
    .join("\n");
  const visual = sectionHtml
    .replace(/^<section\b[^>]*>/, "")
    .replace(/<\/section>\s*$/, "")
    .replace(/<h2\b[^>]*>[\s\S]*?<\/h2>/, "")
    .replace(intentMatch?.[0] ?? "", "")
    .replace(/<script\b[^>]*\btype="text\/plain"[^>]*\bdata-format="[^"]+"[^>]*>[\s\S]*?<\/script>/g, "")
    .trim();
  return { intent, visual, templates };
}

function fallbackPreviewLayout(sectionHtml = "") {
  const openingTag = String(sectionHtml).match(/^<section\b([^>]*)>/)?.[1] ?? "";
  const sourceClasses = openingTag.match(/\bclass="([^"]+)"/)?.[1]
    ?.split(/\s+/)
    .filter(Boolean) ?? [];
  const sectionClasses = ["content-layout__section", ...sourceClasses.filter((className) => className !== "content-layout__section")];
  const width = openingTag.match(/\bdata-preview-width="([^"]+)"/)?.[1] ?? "";
  return {
    sectionClass: [...new Set(sectionClasses)].join(" "),
    width,
  };
}

function normalizeTemplateText(value = "") {
  const lines = String(value).replace(/^\n|\n\s*$/g, "").split("\n");
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.match(/^\s*/)?.[0].length ?? 0);
  const minIndent = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(minIndent)).join("\n").trim();
}

function addPatternDerivedFlag(state, key, value) {
  const normalized = String(value ?? "")
    .trim()
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  if (normalized) state[`${key}${normalized}`] = true;
}

function patternPreviewState(controls = [], overrides = {}) {
  const state = {};
  for (const control of controls) {
    const key = String(control?.name ?? "").trim();
    if (!key) continue;
    const value = Object.prototype.hasOwnProperty.call(overrides, key)
      ? overrides[key]
      : control.default;
    if (control.type === "boolean") {
      state[key] = typeof value === "boolean"
        ? value
        : String(value).trim().toLowerCase() === "true";
    } else if (control.type === "checkbox") {
      const values = Array.isArray(value)
        ? value
        : String(value ?? "").split(",").filter(Boolean);
      state[key] = values.join(",");
      values.forEach((selected) => addPatternDerivedFlag(state, key, selected));
    } else {
      state[key] = value;
      addPatternDerivedFlag(state, key, value);
    }
  }
  return state;
}

// Sections resolve with a stack so a key may nest inside itself, matching the
// Playground shell renderer. An unmatched closing tag stays literal text.
function renderPatternSections(template, state) {
  const source = String(template ?? "");
  const root = [];
  const stack = [{ key: null, children: root }];
  let cursor = 0;
  for (const token of source.matchAll(/\{\{([#^/])(\w[\w-]*)\}\}/g)) {
    stack.at(-1).children.push(source.slice(cursor, token.index));
    cursor = token.index + token[0].length;
    if (token[1] !== "/") {
      const node = { mode: token[1], key: token[2], children: [] };
      stack.at(-1).children.push(node);
      stack.push(node);
      continue;
    }
    const depth = stack.findLastIndex((entry, index) => index > 0 && entry.key === token[2]);
    if (depth < 0) stack.at(-1).children.push(token[0]);
    else stack.length = depth;
  }
  stack.at(-1).children.push(source.slice(cursor));
  const render = nodes => nodes.map(node => (typeof node === "string"
    ? node
    : (Boolean(state[node.key]) === (node.mode === "#") ? render(node.children) : ""))).join("");
  return render(root);
}

function renderPatternTemplate(template, state) {
  const output = renderPatternSections(template, state);

  return output.replace(
    /\{\{(\w[\w-]*)\}\}/g,
    (_, key) => (state[key] != null ? escapeHtml(state[key]) : ""),
  );
}

function patternHtmlTemplate(templates = "") {
  return String(templates).match(
    /<script\b(?=[^>]*\btype="text\/plain")(?=[^>]*\bdata-format="html")[^>]*>([\s\S]*?)<\/script>/,
  )?.[1] ?? "";
}

function renderedPatternMarkup(fallback, previewConfig = {}, overrides = {}) {
  const template = patternHtmlTemplate(fallback.templates);
  if (!template) return fallback.visual;
  const state = patternPreviewState(previewConfig.controls, overrides);
  return renderPatternTemplate(normalizeTemplateText(template), state).trim();
}

function namespacePatternPreviewMarkup(markup, slug) {
  const suffix = `${controlIdPart(slug)}-preview`;
  const ids = [...String(markup).matchAll(/(?:^|\s)id="([^"]+)"/g)]
    .map((match) => match[1]);
  const idMap = new Map(ids.map((id) => [id, `${id}-${suffix}`]));
  if (idMap.size === 0) return markup;

  let output = String(markup).replace(
    /(^|\s)id="([^"]+)"/gm,
    (match, prefix, id) => `${prefix}id="${escapeHtml(idMap.get(id) ?? id)}"`,
  );
  output = output.replace(
    /\b(for|aria-activedescendant|aria-controls|aria-describedby|aria-details|aria-labelledby|aria-owns|headers|list)="([^"]+)"/g,
    (match, attribute, value) => {
      const namespaced = value
        .split(/\s+/)
        .map((id) => idMap.get(id) ?? id)
        .join(" ");
      return `${attribute}="${escapeHtml(namespaced)}"`;
    },
  );
  return output.replace(
    /\bhref="#([^"]+)"/g,
    (match, id) => `href="#${escapeHtml(idMap.get(id) ?? id)}"`,
  );
}


function controlIdPart(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Grouping is decided for the whole region (Configuration Pattern): with no
// groups the Fields sit flat; once any control names a `group`, every Field
// sits in a section Field Set. A control without a group belongs to the
// subject's own Props, listed first. A region left with one group reads flat.
// A section whose controls all share one visibility condition carries it, so
// a hidden child's section leaves with its Fields instead of keeping a legend.
function renderPatternControls(title, controls = [], guide = null) {
  if (!Array.isArray(controls) || controls.length === 0) return "";
  const renderControl = (control) => renderPatternControl(control, guide);
  if (!controls.some((control) => isNonEmptyString(control?.group))) {
    return controls.map(renderControl).join("\n");
  }
  const subjectGroup = `${title} Props`;
  const groups = new Map([[subjectGroup, []]]);
  for (const control of controls) {
    const group = isNonEmptyString(control.group) ? control.group.trim() : subjectGroup;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(control);
  }
  return renderPlaygroundPropGroups([...groups]
    .filter(([, members]) => members.length > 0)
    .map(([group, members]) => {
      const conditions = new Set(members.map((control) => String(control.visibleWhen ?? "").trim()));
      const [visibleWhen] = conditions;
      // A section shared by members with one enabledWhen is disabled while
      // that choice is off; a member's sectionNote is the legend's note.
      const enabledConditions = new Set(members.map((control) => String(control.enabledWhen ?? "").trim()));
      const [enabledWhen] = enabledConditions;
      const sectionNote = members.map((control) => String(control.sectionNote ?? "").trim()).find(Boolean);
      const attributes = {
        ...(conditions.size === 1 && visibleWhen ? { "data-playground-visible-when": visibleWhen } : {}),
        ...(enabledConditions.size === 1 && enabledWhen ? { "data-playground-enabled-when": enabledWhen } : {}),
        ...(sectionNote ? { "data-playground-info": sectionNote } : {}),
      };
      return {
        title: group,
        content: members.map(renderControl).join("\n"),
        ...(members.some((control) => control.dividerBefore === true) ? { dividerBefore: true } : {}),
        ...(Object.keys(attributes).length ? { attributes } : {}),
      };
    }));
}

// A multi-select is one question Field Set of Checkbox options. Authored option
// groups each start their own options row, in authored order, with no legend
// of their own: a nested Field Set would turn the question into a section, and
// a group of one option would wrap a single value. Group notes join the
// question's note (renderPatternControl).
function renderPatternCheckboxGroup(control, { name, options, legendHtml, description = "", descriptionPlacement, attributes }) {
  const selected = new Set(Array.isArray(control.default)
    ? control.default
    : String(control.default ?? "").split(",").filter(Boolean));
  // A multi-select joins its values with a comma unless the prop reads a
  // space-separated list (a slots prop). With every option off it submits
  // emptyValue (a slots prop's none) instead of an empty string.
  const separator = typeof control.separator === "string" && control.separator.length
    ? ` data-separator="${escapeHtml(control.separator)}"`
    : "";
  const emptyValue = typeof control.emptyValue === "string" && control.emptyValue.length
    ? ` data-empty-value="${escapeHtml(control.emptyValue)}"`
    : "";
  const renderOptions = (groupOptions) => groupOptions.map((option) => `<span class="configuration__option"><n-checkbox size="14" data-prop="${escapeHtml(name)}" data-value="${escapeHtml(option.value)}"${separator}${emptyValue} value="${escapeHtml(option.value)}" label="${escapeHtml(option.label)}"${selected.has(option.value) ? " checked" : ""}></n-checkbox></span>`).join("\n");
  const groups = new Map();
  options.forEach((option) => {
    const group = String(option.group ?? "").trim();
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(option);
  });
  const hideLegend = control.hideLabel === true;
  if (![...groups.keys()].some(Boolean)) {
    return renderConfigurationFieldSet({ legendHtml, description, descriptionPlacement, content: renderOptions(options), attributes, hideLegend });
  }
  const content = [...groups].map(([group, groupOptions]) => `<div class="field-set configuration__options" data-layout="inline" data-pattern-playground-control-group="${escapeHtml(controlIdPart(group || "other"))}">
${renderOptions(groupOptions)}
</div>`).join("\n");
  return renderConfigurationFieldSet({ legendHtml, description, descriptionPlacement, content, attributes, layout: "stack", hideLegend });
}

// One configured value is one Field labelled with its prop name: an exclusive
// choice is a Toggle Group or Select, a boolean is a horizontal Field around a
// text-less Checkbox, and a multi-select is a question Field Set. The Field
// keeps data-pattern-playground-control and the control keeps data-prop, the
// hooks the shared Playground runtime and page builders read.
function renderPatternControl(control, guide = null) {
  const name = String(control.name ?? "").trim();
  const options = Array.isArray(control.options) ? control.options : [];
  const fieldLabel = String(control.label ?? "").trim() || name;
  const switchLabel = String(control.switchLabel ?? "").trim();
  // Explanations live in the label's note: a boolean's switch text when it
  // says more than the label, and the notes of authored option
  // groups, which now share one choice control or one multi-select question.
  const optionGroups = [...new Set(options.map((option) => String(option.group ?? "").trim()).filter(Boolean))];
  const note = control.showNotes === false ? "" : [...new Set([
    control.type === "boolean" && switchLabel.toLowerCase() !== fieldLabel.toLowerCase() ? switchLabel : "",
    control.infoNote,
    control.description,
    ...optionGroups.map((group) => (control.groupNotes?.[group] ? `${group}: ${String(control.groupNotes[group]).trim()}` : "")),
  ].map(value => String(value ?? "").trim()).filter(Boolean))].join(" ");
  // The note is the Field's or Field Set's description, shown in its Tooltip.
  const description = note ? { description: note, descriptionPlacement: "tooltip" } : {};
  const labelMarkup = control.labelHref
    ? `<a href="${escapeHtml(control.labelHref)}">${escapeHtml(fieldLabel)}</a>`
    : escapeHtml(fieldLabel);
  const attributes = {
    "data-pattern-playground-control": name,
    ...(control.showNotes === false ? { "data-variant-note": "" } : {}),
    ...(control.visibleWhen ? { "data-playground-visible-when": control.visibleWhen } : {}),
  };
  const renderField = (content) => renderConfigurationField({
    label: fieldLabel,
    ...description,
    content,
    attributes,
  });
  if (control.widget === "binary-selector") {
    return renderField(`<n-binary-selector size="14" data-prop="${escapeHtml(name)}" label="${escapeHtml(fieldLabel)}" value="${escapeHtml(control.default)}" options="${escapeHtml(JSON.stringify(options))}"></n-binary-selector>`);
  }
  if (control.type === "boolean") {
    return renderConfigurationBoolean({
      label: fieldLabel,
      ...description,
      checked: control.default === true,
      attributes: { "data-prop": name },
      fieldAttributes: attributes,
    });
  }
  if (control.type === "number") {
    const value = control.default == null ? "" : String(control.default);
    const min = control.min == null ? "" : ` min="${escapeHtml(control.min)}"`;
    const max = control.max == null ? "" : ` max="${escapeHtml(control.max)}"`;
    const step = control.step == null ? "" : ` step="${escapeHtml(control.step)}"`;
    return renderField(`<n-input size="14" type="number" label="" show-label="false" value="${escapeHtml(value)}"${min}${max}${step} data-prop="${escapeHtml(name)}"></n-input>`);
  }
  if (control.type === "text") {
    return renderField(`<n-input size="14" type="text" label="" show-label="false" value="${escapeHtml(control.default)}" data-prop="${escapeHtml(name)}"></n-input>`);
  }
  if (control.type === "checkbox") {
    return renderPatternCheckboxGroup(control, {
      name,
      options,
      legendHtml: labelMarkup,
      ...description,
      attributes,
    });
  }
  // An exclusive choice lists every option, grouped ones included, in authored
  // order; the helper picks Toggle Group or Select from the option count. It
  // starts at control.default and marks the canonical default.
  return renderField(renderConfigurationChoice({
    options,
    value: control.default,
    defaultValue: canonicalControlDefault(control, guide),
    attributes: { "data-prop": name },
  }));
}

function renderPatternOutputs(title, outputs = []) {
  if (!Array.isArray(outputs) || outputs.length === 0) return "";
  return `<dl class="playground__state" aria-label="${escapeHtml(title)} playground state" aria-live="polite">
${outputs.map((output) => `  <div>
    <dt>${escapeHtml(output.label)}=</dt>
    <dd><output data-pattern-preview-output="${escapeHtml(output.name)}">${escapeHtml(output.default)}</output></dd>
  </div>`).join("\n")}
</dl>`;
}

function renderPatternLivePreview(title, livePreview) {
  const adapter = String(livePreview?.adapter ?? "").trim();
  if (!adapter) return "";
  return `<div class="pattern-live-preview-launcher" data-pattern-live-preview-launcher>
  <n-button surface="outlined" size="14" shape="round" slots="label start-icon" start-icon="arrow_outward" label="Live Preview" data-pattern-live-preview-open></n-button>
  <span class="pattern-live-preview-launcher__status typography-body-14" role="status" aria-live="polite" data-pattern-live-preview-status>Ready to open a synchronized ${escapeHtml(title)} preview.</span>
</div>`;
}

// The catalog consumes the same registered pattern host as products. Existing
// rendered anatomy remains intact and is adopted by the host's shared runtime.
function registeredPatternMarkup(slug, markup) {
  if (!markup.trim() || new RegExp(`<n-${slug}(?:\\s|>)`).test(markup)) return markup;
  return `<n-${slug} data-pattern-adopt>\n${markup}\n</n-${slug}>`;
}

function registeredPatternTemplates(slug, templates) {
  return templates.replace(/(<script\b[^>]*\bdata-format="(?:html|HTML)"[^>]*>)([\s\S]*?)(<\/script>)/g,
    (_match, start, markup, end) => `${start}\n${registeredPatternMarkup(slug, markup.trim())}\n${end}`);
}

function renderPatternPlayground({
  title,
  slug,
  fallbackSection,
  inlineSource,
  previewConfig = {},
  guide = null,
}) {
  const fallback = fallbackPreviewParts(fallbackSection);
  if (!fallback.visual) return "";
  const fallbackLayout = fallbackPreviewLayout(fallbackSection);

  const preview = registeredPatternMarkup(slug, renderedPatternMarkup(fallback, previewConfig));
  const intent = previewConfig.showIntent === false
    ? ""
    : fallback.intent
      || `Interact with the live ${title} pattern in the shared playground layout used by component pages.`;
  const intentMarkup = intent
    ? `  <p class="content-layout__intent">${escapeHtml(intent)}</p>\n`
    : "";
  const controls = renderPatternControls(title, previewConfig.controls ?? [], guide);
  const state = renderPatternOutputs(title, previewConfig.outputs);
  const livePreview = renderPatternLivePreview(title, previewConfig.livePreview);
  const playgroundId = `${slug}-pattern-playground`;
  const initialPrompt = isNonEmptyString(previewConfig.initialPrompt)
    ? previewConfig.initialPrompt
    : `Build the nanaOS ${title} Pattern with its default configuration.`;
  const promptOwner = String(previewConfig.promptOwner ?? "").trim();
  const generatedOutputs = [
    state
      ? renderPlaygroundOutput({
          title: "State",
          content: state,
        })
      : "",
    renderPlaygroundOutput({
      title: "Prompt for AI",
      attributes: {
        "data-playground-prompt": true,
      },
      content: `<n-code collapsible expand-label="View prompt" collapse-label="Collapse prompt" language="Plain Text" label="${escapeHtml(title)} AI prompt" copy-label="Copy prompt" copy-feedback="confetti" data-playground-prompt-output>${escapeHtml(initialPrompt)}</n-code>`,
    }),
    renderPlaygroundOutput({
      title: "Code",
      attributes: {
        "data-playground-code": true,
      },
      content: `<n-code collapsible expand-label="View code" collapse-label="Collapse code" language="HTML" label="${escapeHtml(title)} pattern code" copy-label="Copy code" copy-feedback="confetti" data-code-for="${escapeHtml(playgroundId)}">${escapeHtml(preview)}</n-code>`,
    }),
  ].filter(Boolean).join("\n");

  const previewWidth = fallbackLayout.width
    ? fallbackLayout.width
    : "";
  const livePreviewAdapter = String(previewConfig.livePreview?.adapter ?? "").trim();
  const livePreviewAttributes = livePreviewAdapter
    ? ` data-pattern-live-preview="${escapeHtml(livePreviewAdapter)}" data-pattern-live-preview-pattern="${escapeHtml(slug)}" data-pattern-live-preview-label="${escapeHtml(title)}"`
    : "";
  const previewStageClass = [
    "playground__preview",
    "recipe-playground-preview",
  ].join(" ");
  const playground = renderPlaygroundPattern({
    label: `${title} playground configuration`,
    playgroundId,
    side: "bottom",
    configurationKind: "controls",
    stageContent: preview,
    stageClass: previewStageClass
      .split(/\s+/)
      .filter((className) => className !== "playground__preview")
      .join(" "),
    configuration: `    <div class="configuration__fields field-group" data-playground-controls>
${mapLinesOutsideRawText(controls, (line) => `      ${line}`)}
    </div>`,
    outputs: mapLinesOutsideRawText(generatedOutputs, (line) => `    ${line}`),
    templates: registeredPatternTemplates(slug, fallback.templates),
    attributes: {
      "data-playground-source-kind": "authored-pattern-section",
      "data-playground-source": inlineSource,
      "data-pattern-playground-source": "inline",
      ...(promptOwner ? { "data-playground-prompt-owner": promptOwner } : {}),
      // data-preview-width is a Content Layout breakout request. Forward it to
      // that pattern's public data-lane API so the stage can actually
      // leave the 720 reading column instead of only declaring that it wants to.
      ...(previewWidth ? { "data-width": previewWidth, "data-lane": previewWidth } : {}),
    },
  });
  // Full-page patterns keep a configuration owner for snapshot handoff while
  // the catalog shows only the shared launcher. The live page unwraps it.
  const workbench = previewConfig.launchOnly
    ? `<div data-pattern-live-preview-workbench hidden>\n${playground}\n</div>`
    : playground;
  // A launch-only page may drop the heading, so the section reads as the
  // Live Preview launcher alone directly under the hero.
  const heading = previewConfig.showHeading === false ? "" : "  <h2>Playground</h2>\n";

  return `<section class="${escapeHtml(fallbackLayout.sectionClass)}" id="playground"${livePreviewAttributes}>
${heading}${intentMarkup}${livePreview ? mapLinesOutsideRawText(livePreview, (line) => `  ${line}`) : ""}
${mapLinesOutsideRawText(workbench, (line) => `  ${line}`)}
</section>`;
}

// A pattern may author its real anatomy in the guide, the same way a recipe
// authors markup.compositionTrees. Each entry is { name, description, lines }.
function patternAuthoredTrees(guide) {
  return (Array.isArray(guide?.compositionTrees) ? guide.compositionTrees : [])
    .filter((tree) => Array.isArray(tree?.lines) && tree.lines.some((line) => String(line).trim()))
    .map((tree) => ({
      name: String(tree.name ?? "").trim(),
      description: String(tree.description ?? "").trim(),
      lines: tree.lines.map((line) => String(line)),
    }))
    .filter((tree) => tree.name);
}

// Fallback for patterns that have not authored an anatomy yet: the dependency
// list. It answers "what does this use", not "what goes inside what".
function patternCompositionTree(title, guide) {
  const components = [...new Set(guide?.["components-used"] ?? [])]
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => `Component: ${titleFromSlug(item)}`);
  const capabilities = [...new Set(guide?.["capabilities-used"] ?? [])]
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => `Capability: ${item}`);
  const nodes = [...components, ...capabilities];
  if (nodes.length === 0) nodes.push("Authored structural composition");

  return [
    `${title} Pattern`,
    ...nodes.map((node, index) => `${index === nodes.length - 1 ? "└─" : "├─"} ${node}`),
  ].join("\n");
}

function patternCompositionDetails(sectionsHtml = "") {
  const excluded = new Set([
    "playground",
    "preview",
    "examples",
    "overview",
    "relationships",
    "source",
    "guide-json",
    "accessibility",
    "api",
    "contract",
  ]);

  return docSectionBlocks(sectionsHtml)
    .filter((section) => section.id && !excluded.has(section.id))
    .map((section) => section.html
      .replace(
        /^<section\b[^>]*>/,
        `<div class="content-layout__flow" data-pattern-composition-detail="${escapeHtml(section.id)}">`,
      )
      .replace(
        /<h2\b[^>]*>([\s\S]*?)<\/h2>/,
        '<h3 class="content-layout__subheading">$1</h3>',
      )
      .replace(/<\/section>\s*$/, "</div>"))
    .join("\n\n");
}

function renderPatternTreeBlock({ label, description, lines }) {
  // Encoded newlines keep the whole tree on one physical line of HTML. A raw
  // newline would let the page builder's indentation pass shift every line but
  // the first, which bends the tree out of alignment.
  const tree = lines.map((line) => escapeHtml(line)).join("&#10;");
  const heading = description
    ? `${mapLinesOutsideRawText(renderHeadingBodyComposition({ headline: label, body: description }), (line) => `      ${line}`)}
`
    : "";
  return `${heading}      <div class="content-layout__composition-tree">
        <n-code mode="read" actions="copy" language="Plain Text" label="${escapeHtml(label)} composition tree" copy-label="Copy ${escapeHtml(label)} composition tree">${tree}</n-code>
      </div>`;
}

function renderPatternComposition({ title, guide, sectionsHtml }) {
  const details = patternCompositionDetails(sectionsHtml);
  const authored = patternAuthoredTrees(guide);
  const intent = authored.length
    ? `Use the following composition to build a <code>${escapeHtml(title)}</code> Pattern. Every part is a public component instance or a pattern region:`
    : `Use the following composition to build a <code>${escapeHtml(title)}</code> Pattern:`;
  const trees = authored.length
    ? authored
      .map((tree) => renderPatternTreeBlock({
        label: tree.name,
        description: tree.description,
        lines: tree.lines,
      }))
      .join("\n")
    : renderPatternTreeBlock({
      label: title,
      description: "",
      lines: patternCompositionTree(title, guide).split("\n"),
    });

  return `<section class="content-layout__section" id="composition">
  <h2>Composition</h2>
  <div class="content-layout__composition">
    <div class="content-layout__composition-block">
      <p class="content-layout__intent">${intent}</p>
${trees}
    </div>
${details ? `    <div class="content-layout__composition-block content-layout__flow">
${mapLinesOutsideRawText(details, (line) => `      ${line}`)}
    </div>` : ""}
  </div>
</section>`;
}

function renderPatternPreview({ title, slug, fallbackSection, previewConfig = {} }) {
  const fallback = fallbackPreviewParts(fallbackSection);
  const markup = namespacePatternPreviewMarkup(
    registeredPatternMarkup(slug, renderedPatternMarkup(fallback, previewConfig)),
    slug,
  );
  const controls = Array.isArray(previewConfig.controls) ? previewConfig.controls : [];
  const previewHeading = String(previewConfig.previewHeading ?? "Preview");
  const previewTitle = String(previewConfig.previewTitle ?? "Default composition");
  const previewTableLabel = String(previewConfig.previewTableLabel ?? `${title} default composition preview`);
  const previewPropertiesNote = String(previewConfig.previewPropertiesNote ?? "").trim();
  const properties = controls.length
    ? `<dl class="data-table__preview-props" aria-label="${escapeHtml(title)} default pattern properties">
${controls.map((control) => `      <div><dt>${escapeHtml(control.name)}=</dt><dd>${escapeHtml(control.default)}</dd></div>`).join("\n")}
    </dl>`
    : `<span class="content-layout__note">${escapeHtml(previewPropertiesNote || "No configurable properties.")}</span>`;
  const titleId = `${controlIdPart(slug)}-default-preview-title`;

  return `<section class="content-layout__section" id="examples">
  <h2>${escapeHtml(previewHeading)}</h2>
  <div class="content-layout__examples recipe-preview-examples" aria-label="${escapeHtml(title)} preview examples">
    <section class="preview-table" aria-labelledby="${escapeHtml(titleId)}">
      <h4 id="${escapeHtml(titleId)}" class="typography-title-16 preview-table__heading">${escapeHtml(previewTitle)}</h4>
      <n-table>
        <table class="data-table data-table--preview" aria-label="${escapeHtml(previewTableLabel)}">
          <tbody>
            <tr>
              <th scope="row">Preview</th>
              <td><div class="data-table__preview-items">
${mapLinesOutsideRawText(markup, (line) => `                ${line}`)}
              </div></td>
            </tr>
            <tr>
              <th scope="row">Properties</th>
              <td>
${mapLinesOutsideRawText(properties, (line) => `                ${line}`)}
              </td>
            </tr>
          </tbody>
        </table>
      </n-table>
    </section>
  </div>
</section>`;
}

function patternPropDefault(guide, prop) {
  if (prop?.default !== undefined) return prop.default;
  if (guide?.defaults?.[prop?.name] !== undefined) return guide.defaults[prop.name];
  if (guide?.guidelines?.defaults?.[prop?.name] !== undefined) {
    return guide.guidelines.defaults[prop.name];
  }
  return undefined;
}

// The canonical default a choice marks and API Reference lists. A
// control starts at `default`; it marks an explicit `defaultValue` (null when
// no offered option is canonical), else the default of the guide prop it is
// named after, else its starting value, as example and framing controls do.
function canonicalControlDefault(control, guide) {
  if (control.defaultValue !== undefined) return control.defaultValue;
  const prop = (Array.isArray(guide?.props) ? guide.props : [])
    .find((candidate) => candidate?.name === control.name);
  const canonical = prop ? patternPropDefault(guide, prop) : undefined;
  return canonical === undefined ? control.default : canonical;
}

function patternApiEntries(guide, previewConfig = {}) {
  const controls = Array.isArray(previewConfig.controls) ? previewConfig.controls : [];
  const props = Array.isArray(guide?.props) ? guide.props : [];
  const propByName = new Map(props.map((prop) => [prop.name, prop]));
  const entries = controls.filter((control) => control.internal !== true).map((control) => ({
    name: control.name,
    values: ["boolean", "number", "text"].includes(control.type) || propByName.get(control.name)?.type === "string"
      ? null
      : (Array.isArray(control.options) ? control.options.map((option) => option.value) : []),
    type: control.type === "text" || propByName.get(control.name)?.type === "string" ? "string" : control.type === "boolean" || control.type === "number" ? control.type : "",
    default: canonicalControlDefault(control, guide) ?? undefined,
    description: control.description
      ?? propByName.get(control.name)?.description
      ?? "Configuration axis demonstrated by the live Pattern playground.",
  }));
  const seen = new Set(entries.map((entry) => entry.name));

  for (const prop of props) {
    if (!prop?.name || seen.has(prop.name)) continue;
    entries.push({
      name: prop.name,
      values: Array.isArray(prop.type) ? prop.type : null,
      type: Array.isArray(prop.type)
        ? ""
        : typeof prop.type === "string"
          ? prop.type
          : JSON.stringify(prop.type ?? "unknown"),
      default: patternPropDefault(guide, prop),
      description: [
        prop.owner ? `${titleFromSlug(prop.owner)}-owned.` : "",
        prop.description ?? "",
      ].filter(Boolean).join(" "),
    });
    seen.add(prop.name);
  }

  return entries;
}

function renderPatternApiValues(entry) {
  if (Array.isArray(entry.values)) {
    return entry.values
      .map((value) => {
        const isDefault = String(value) === String(entry.default);
        return `<span class="recipe-api__value"${isDefault ? " data-default" : ""}><code>${escapeHtml(value)}</code>${isDefault ? '<span class="recipe-api__default-marker" aria-label="default">*</span>' : ""}</span>`;
      })
      .join(" ");
  }

  return [
    `<code>${escapeHtml(entry.type || "unknown")}</code>`,
    entry.default !== undefined
      ? `<span class="recipe-api__value" data-default><code>${escapeHtml(entry.default)}</code><span class="recipe-api__default-marker" aria-label="default">*</span></span>`
      : "",
  ].filter(Boolean).join(" ");
}

function docSectionInner(sectionHtml = "") {
  return String(sectionHtml)
    .replace(/^<section\b[^>]*>/, "")
    .replace(/<\/section>\s*$/, "")
    .replace(/<h2\b[^>]*>[\s\S]*?<\/h2>/, "")
    .trim();
}

function patternSizeRelationValues(guide) {
  const metadata = guide?.sizeRelations;
  if (!isPlainObject(metadata)) return [];
  const prop = (guide?.props ?? []).find((candidate) => candidate?.name === metadata.axis);
  return Array.isArray(prop?.type) ? prop.type.map(String) : [];
}

function renderPatternRelationMapping(name, relation, size) {
  const value = relation?.values?.[size];
  if (value === undefined) return "";
  const ownership = relation?.kind === "component-size" ? "forwarded" : "owned";
  const note = relation?.note
    ? `<span class="size-relations__note">${escapeHtml(relation.note)}</span>`
    : "";
  return `<div class="size-relations__mapping" data-size-relations-ownership="${ownership}" data-size-relations-relation="${escapeHtml(name)}">
    <code>${escapeHtml(name)}</code>
    <code>${escapeHtml(value)}</code>
    <span class="size-relations__family">${escapeHtml(relation.family)} · ${escapeHtml(relation.progression)}</span>
    ${note}
  </div>`;
}

export function renderPatternSizeRelations({ title, guide }) {
  const metadata = guide?.sizeRelations;
  const sizes = patternSizeRelationValues(guide);
  if (!isPlainObject(metadata) || sizes.length === 0 || !isPlainObject(metadata.relations)) return "";

  const relations = Object.entries(metadata.relations);
  const anchor = metadata.relations[metadata.anchor];
  const ownedRelations = relations.filter(
    ([name, relation]) => name !== metadata.anchor && relation?.kind !== "component-size",
  );
  const forwardedRelations = relations.filter(
    ([name, relation]) => name !== metadata.anchor && relation?.kind === "component-size",
  );
  const invariants = isPlainObject(metadata.invariants)
    ? Object.entries(metadata.invariants)
      .map(([key, value]) => `<div class="size-relations__invariant"><code>${escapeHtml(key)}</code><code>${escapeHtml(value)}</code></div>`)
      .join("")
    : `<span class="size-relations__empty">None declared.</span>`;

  const relationCell = (entries, size) => entries.length > 0
    ? entries.map(([name, relation]) => renderPatternRelationMapping(name, relation, size)).join("")
    : `<span class="size-relations__empty">None.</span>`;
  const axisProp = (guide.props ?? []).find((prop) => prop.name === metadata.axis);
  const defaultValue = axisProp?.default ?? guide?.defaults?.[metadata.axis];
  const rows = sizes.map((size, index) => `<tr data-size-relations-row data-size="${escapeHtml(size)}">
     <th scope="row"><code>${escapeHtml(size)}</code>${String(size) === String(defaultValue) ? '<span class="recipe-api__default-marker" aria-label="default">*</span>' : ""}</th>
     <td>${anchor ? renderPatternRelationMapping(metadata.anchor, anchor, size) : ""}</td>
     <td data-size-relations-column="owned">${relationCell(ownedRelations, size)}</td>
     <td data-size-relations-column="forwarded">${relationCell(forwardedRelations, size)}</td>
      ${index === 0 ? `<td rowspan="${sizes.length}" class="size-relations__invariants">${invariants}</td>` : ""}
   </tr>`).join("\n");

  const headingId = `${controlIdPart(title)}-size-relations-title`;
  return `<section class="recipe-api__block content-layout__flow size-relations size-relations--pattern" data-size-relations data-size-relations-kind="pattern" aria-labelledby="${escapeHtml(headingId)}">
    <div class="size-relations__heading">
      <div>
        <h3 id="${escapeHtml(headingId)}">Size Relations</h3>
        <p class="content-layout__intent">Pattern-owned geometry and forwarded child-component sizes are shown separately. Relation names are metadata, not public props.</p>
      </div>
      <div class="size-relations__legend" aria-label="Size Relations ownership legend">
        <n-tag size="14" data-size-relations-legend="owned">Pattern-owned</n-tag>
        <n-tag size="14" data-size-relations-legend="forwarded">Forwarded child</n-tag>
      </div>
    </div>
    <n-table column-sizing>
      <table class="data-table recipe-api__table size-relations__table" aria-label="${escapeHtml(title)} pattern Size Relations">
        <colgroup>
          <col data-width="content">
          <col data-width="fill">
          <col data-width="fill">
          <col data-width="fill">
          <col data-width="fill">
        </colgroup>
        <thead>
          <tr><th scope="col">Public size</th><th scope="col">Anchor</th><th scope="col">Pattern-owned geometry</th><th scope="col">Forwarded child sizes</th><th scope="col">Invariants</th></tr>
        </thead>
        <tbody>
    ${rows}
        </tbody>
      </table>
    </n-table>
  </section>`;
}

function renderPatternApiReference({
  title,
  slug,
  guide,
  previewConfig = {},
  sectionsHtml = "",
  slots = [],
}) {
  const entries = patternApiEntries(guide, previewConfig);
  const rows = entries.map((entry) => `        <tr>
          <td><code>${escapeHtml(entry.name)}</code></td>
          <td class="recipe-api__values">${renderPatternApiValues(entry)}</td>
          <td>${escapeHtml(entry.description || "Pattern-owned configuration.")}</td>
        </tr>`).join("\n");
  const authoredApi = docSectionById(sectionsHtml, "api")
    || docSectionById(sectionsHtml, "contract");
  const authoredApiBody = docSectionInner(authoredApi);
  const apiTitleId = `${controlIdPart(slug)}-pattern-api-title`;
  const structuralTitleId = `${controlIdPart(slug)}-structural-api-title`;
  const apiHeading = renderHeadingBodyComposition({
    headline: `${title} Pattern`,
    body: "Pattern API describes composition and product-owned configuration. It does not introduce a custom element.",
    headlineId: apiTitleId,
  });
  const structuralHeading = renderHeadingBodyComposition({
    headline: "Structural API",
    body: "Authored selectors, attributes, and responsibilities specific to this Pattern.",
    headlineId: structuralTitleId,
  });
  const sizeRelations = renderPatternSizeRelations({ title, guide });
  // The recipe's slots are public API too: where the product's elements go.
  const slotsTitleId = `${controlIdPart(slug)}-pattern-slots-title`;
  const slotRows = slots.map((slot) => `        <tr>
          <td><code>${escapeHtml(slot.name)}</code></td>
          <td><code>${escapeHtml(slot.element ?? "")}${slot.className ? `.${escapeHtml(slot.className)}` : ""}</code></td>
          <td>${escapeHtml(slot.description || "Product-owned content.")}</td>
        </tr>`).join("\n");
  const slotsHeading = renderHeadingBodyComposition({
    headline: "Slots",
    body: "Where the product's elements go, each with slot=\"name\". A region shows only when its slot has content.",
    headlineId: slotsTitleId,
  });
  const slotsBlock = slotRows ? `  <section class="recipe-api__block content-layout__flow" aria-labelledby="${escapeHtml(slotsTitleId)}">
${mapLinesOutsideRawText(slotsHeading, (line) => `    ${line}`)}
    <n-table column-sizing>
      <table class="data-table recipe-api__table" aria-label="${escapeHtml(title)} Pattern slots">
        <colgroup>
          <col data-width="content">
          <col data-width="content">
          <col data-width="fill">
        </colgroup>
        <thead>
          <tr><th scope="col">Slot</th><th scope="col">Region</th><th scope="col">Responsibility</th></tr>
        </thead>
        <tbody>
${slotRows}
        </tbody>
      </table>
    </n-table>
  </section>
` : "";

  return `<section class="content-layout__section recipe-api" id="contract">
  <div class="content-layout__section-heading-row">
    <h2 class="content-layout__section-heading">API Reference</h2>
    <n-tag size="14">* default</n-tag>
  </div>
  <section class="recipe-api__block content-layout__flow" aria-labelledby="${escapeHtml(apiTitleId)}">
${mapLinesOutsideRawText(apiHeading, (line) => `    ${line}`)}
    <n-table column-sizing>
      <table class="data-table recipe-api__table" aria-label="${escapeHtml(title)} Pattern API reference">
        <colgroup>
          <col data-width="content">
          <col data-width="fill">
          <col data-width="fill">
        </colgroup>
        <thead>
          <tr><th scope="col">API</th><th scope="col">Type / value</th><th scope="col">Responsibility</th></tr>
        </thead>
        <tbody>
${rows}
        </tbody>
      </table>
    </n-table>
  </section>
${slotsBlock}${sizeRelations ? `${sizeRelations}\n` : ""}${authoredApiBody ? `  <section class="recipe-api__block content-layout__flow" aria-labelledby="${escapeHtml(structuralTitleId)}">
${mapLinesOutsideRawText(structuralHeading, (line) => `    ${line}`)}
${mapLinesOutsideRawText(authoredApiBody, (line) => `    ${line}`)}
  </section>` : ""}
</section>`;
}

async function patternGuideFromRecipe(recipe, repoRoot) {
  const guideFile = (Array.isArray(recipe.source) ? recipe.source : [])
    .find((source) => source.endsWith(".guide.json"));
  if (!guideFile || !(await pathExists(path.join(repoRoot, guideFile)))) {
    return { file: "", guide: null };
  }
  return {
    file: guideFile,
    guide: resolveContentBlockGuide(JSON.parse(await fs.readFile(path.join(repoRoot, guideFile), "utf8"))),
  };
}

async function patternRelationships(recipe, guide, repoRoot) {
  const registries = new Map();
  // Each component links to the page that documents it (its recipe's catalog
  // routing): its own page, or the page, mode and anchor it lives on. One the
  // catalog documents on no page is named without a link.
  const componentItems = await Promise.all([...new Set(guide?.["components-used"] ?? [])]
    .filter((component) => typeof component === "string" && component.trim())
    .map(async (component) => {
      const href = componentCatalogHref(
        await readComponentRegistry(repoRoot, component, registries) ?? { slug: component },
      );
      return { label: titleFromSlug(component), ...(href ? { href } : {}) };
    }));
  const relatedPatternItems = [...new Set(guide?.references ?? [])]
    .filter(
      (reference) =>
        typeof reference === "string" &&
        /^src\/patterns\/[^/]+\/[^/]+\.guide\.json$/.test(reference),
    )
    .map((reference) => {
      const slug = reference.split("/")[2];
      const href = patternCatalogHref(slug);
      return { label: titleFromSlug(slug), ...(href ? { href } : {}) };
    })
    .filter((item) => item.label !== recipe.title);

  return [
    ...(Array.isArray(recipe.relationships) ? recipe.relationships : []),
    { label: "Built with", items: componentItems },
    { label: "Related patterns", items: relatedPatternItems },
  ];
}


export async function enrichPatternRecipe(recipe, { sectionsHtml, repoRoot, authoredExamplesHtml }) {
  recipe = resolveContentBlockControls(recipe);
  if (recipe.kind !== "pattern") return { recipe, sectionsHtml };

  const { guide } = await patternGuideFromRecipe(recipe, repoRoot);
  if (guide?.sizeRelations !== undefined) {
    await assertPatternSizeRelations(guide, {
      repoRoot,
      source: `${recipe.slug}.guide.json`,
    });
  }
  const catalogPlayground = patternCatalogPlaygrounds[recipe.slug];
  const authoredPreviewConfig = recipe.preview;
  const rawPreviewConfig = authoredPreviewConfig ?? (catalogPlayground
    ? {
        section: "playground",
        chrome: "playground",
        controls: catalogPlayground.controls,
        ...(catalogPlayground.catalogMode === "launch-only" ? { launchOnly: true } : {}),
        ...(catalogPlayground.livePreview ? { livePreview: catalogPlayground.livePreview } : {}),
        ...(catalogPlayground.promptOwner ? { promptOwner: catalogPlayground.promptOwner } : {}),
      }
    : null);
  const livePreview = rawPreviewConfig?.livePreview
    || catalogPlayground?.livePreview
    || { adapter: recipe.slug };
  const previewConfig = rawPreviewConfig
    ? {
        ...rawPreviewConfig,
        livePreview,
      }
    : null;
  const staticCatalogPlayground = catalogPlayground?.catalogMode === "static";
  const staticPreviewConfig = staticCatalogPlayground
    ? {
        controls: [],
        previewHeading: catalogPlayground.previewHeading,
        previewTitle: catalogPlayground.previewTitle,
        previewTableLabel: catalogPlayground.previewTableLabel,
        previewPropertiesNote: catalogPlayground.previewPropertiesNote,
      }
    : null;
  const catalogPlaygroundSectionId = String(catalogPlayground?.sectionHtml ?? "")
    .match(/\bid="([^"]+)"/)?.[1] ?? "playground";
  const sectionsWithCatalogPlayground = !docSectionById(sectionsHtml, catalogPlaygroundSectionId) && catalogPlayground
    ? [catalogPlayground.sectionHtml, sectionsHtml].filter(Boolean).join("\n\n")
    : sectionsHtml;
  const authoredPreviewId = ["playground", "preview", "examples"]
    .find((id) => Boolean(docSectionById(sectionsWithCatalogPlayground, id))) ?? "";
  const authoredPreview = authoredPreviewId ? docSectionById(sectionsWithCatalogPlayground, authoredPreviewId) : "";
  const previewControls = Array.isArray(previewConfig?.controls) ? previewConfig.controls : [];
  if (!authoredPreview) {
    throw new Error(`${recipe.title} pattern catalog page must declare an authored inline playground section or a catalog playground fixture.`);
  }
  if (authoredPreview && previewControls.length === 0 && !staticCatalogPlayground) {
    throw new Error(`${recipe.title} pattern playground must declare preview.controls; use a plain documentation section when no customization axis exists.`);
  }
  if (/\bclass="[^"]*\bpreview-table\b/.test(authoredPreview)) {
    throw new Error(`${recipe.title} pattern playground must render the pattern UI directly; nested preview tables are not allowed.`);
  }
  if (/Interactive preview/i.test(authoredPreview)) {
    throw new Error(`${recipe.title} pattern playground must not render a passive Interactive preview status.`);
  }
  const playground = renderPatternPlayground({
    title: recipe.title,
    slug: recipe.slug,
    fallbackSection: authoredPreview,
    inlineSource: recipe.sections.source || "generated pattern guide",
    previewConfig: previewConfig ?? {},
    guide,
  });
  const remainingSections = withoutDocSections(
    sectionsWithCatalogPlayground,
    new Set(["playground", "preview", "attached-components", "accessibility", authoredPreviewId].filter(Boolean)),
  );
  const composition = renderPatternComposition({
    title: recipe.title,
    guide,
    sectionsHtml: remainingSections,
  });
  // sections.examples is the Preview's source; false omits the Preview and
  // its TOC entry, where the Playground already shows the pattern's one
  // composition (Page Header), as sections.apiReference: false omits the
  // API Reference.
  const examplesSource = recipe.sections.examples;
  if (examplesSource !== undefined && examplesSource !== false && !isNonEmptyString(examplesSource)) {
    throw new Error(`${recipe.title} pattern catalog sections.examples must be a non-empty source path, or false to omit the Preview.`);
  }
  const preview = previewConfig?.launchOnly || examplesSource === false ? "" : examplesSource
    ? authoredExamplesHtml ?? await fs.readFile(path.join(repoRoot, examplesSource), "utf8")
    : renderPatternPreview({
        title: recipe.title,
        slug: recipe.slug,
        fallbackSection: authoredPreview,
        previewConfig: staticPreviewConfig ?? previewConfig ?? {},
      });
  const registry = await readComponentRegistry(repoRoot, recipe.slug, new Map());
  const apiReference = recipe.sections.apiReference === false ? "" : renderPatternApiReference({
    title: recipe.title,
    slug: recipe.slug,
    guide,
    previewConfig: staticPreviewConfig ?? previewConfig ?? {},
    sectionsHtml: remainingSections,
    slots: Array.isArray(registry?.slots) ? registry.slots : [],
  });
  const normalizedSectionsHtml = [playground, composition, preview, apiReference]
    .filter(Boolean)
    .join("\n\n");
  const normalizedSource = [
    ...(Array.isArray(recipe.source) ? recipe.source : []),
    ...(examplesSource ? [examplesSource] : []),
    ...(catalogPlayground ? [PATTERN_CATALOG_PLAYGROUNDS_SOURCE] : []),
  ].filter((value, index, values) => values.indexOf(value) === index);
  const normalizedRecipe = {
    ...recipe,
    ...(guide?.sizeRelations ? { sizeRelations: guide.sizeRelations } : {}),
    source: normalizedSource,
    preview: playground
      ? {
          ...(previewConfig ?? {}),
          section: "playground",
          chrome: "playground",
        }
      : null,
    relationships: await patternRelationships(recipe, guide, repoRoot),
  };

  return { recipe: normalizedRecipe, sectionsHtml: normalizedSectionsHtml };
}

function renderVariants(variants = []) {
  if (!Array.isArray(variants) || variants.length === 0) return "";
  return `<section class="content-layout__section" id="variants">
  <h2>Variants</h2>
  <p class="content-layout__intent">Named variants from the pattern guide.</p>
  <div class="doc-overview-grid">
${variants.map((variant) => `    <div class="doc-overview-card">
      <h3>${escapeHtml(variant.name ?? "Variant")}</h3>
      ${variant.description ? `<p>${escapeHtml(variant.description)}</p>` : ""}
      ${variant.mixin ? `<p><strong>Mixin:</strong> <code>${escapeHtml(variant.mixin)}</code></p>` : ""}
      ${Array.isArray(variant.consumers) && variant.consumers.length ? `<p><strong>Consumers:</strong> ${variant.consumers.map((consumer) => `<code>${escapeHtml(consumer)}</code>`).join(", ")}</p>` : ""}
      ${Array.isArray(variant["candidate-consumers"]) && variant["candidate-consumers"].length ? `<p><strong>Candidate consumers:</strong> ${variant["candidate-consumers"].map((consumer) => `<code>${escapeHtml(consumer)}</code>`).join(", ")}</p>` : ""}
    </div>`).join("\n")}
  </div>
</section>`;
}

function renderMotion(motion) {
  if (!motion || typeof motion !== "object" || Array.isArray(motion)) return "";
  return `<section class="content-layout__section" id="motion">
  <h2>Motion</h2>
  <p class="content-layout__intent">Motion semantics declared by the pattern guide.</p>
  ${jsonBlock(motion)}
</section>`;
}

export async function patternGuideRecipe({ file, repoRoot }) {
  const guide = resolveContentBlockGuide(JSON.parse(await fs.readFile(path.join(repoRoot, file), "utf8")));
  if (guide?.sizeRelations !== undefined) {
    await assertPatternSizeRelations(guide, { repoRoot, source: file });
  }
  const slug = path.basename(path.dirname(file));
  const title = (guide.name || `${titleFromSlug(slug)} Pattern`).replace(/\s+Pattern$/, "");
  const description = sentence(guide.description, `${title} pattern.`);
  const heroLede = sentence(guide.intent, description);
  const catalogPlayground = patternCatalogPlaygrounds[slug];
  // A catalog playground fixture may attach a page head (runtime scripts) to a
  // guide-only page, the same sections.head contract authored page recipes use.
  const catalogHead = isNonEmptyString(catalogPlayground?.head) ? catalogPlayground.head : "";
  // It may also attach the Preview's examples source (sections.examples), or
  // omit the Preview with examples: false.
  const catalogExamples = catalogPlayground?.examples === false
    ? false
    : isNonEmptyString(catalogPlayground?.examples) ? catalogPlayground.examples : "";
  const source = [
    file,
    ...(catalogPlayground ? [PATTERN_CATALOG_PLAYGROUNDS_SOURCE] : []),
    ...(catalogHead ? [catalogHead] : []),
    ...(Array.isArray(guide.references) ? guide.references : []),
  ];

  const overview = `<section class="content-layout__section" id="overview">
  <h2>Overview</h2>
  <p class="content-layout__intent">${escapeHtml(heroLede)}</p>
  <dl class="doc-prop-list">
    <div><dt>Scope</dt><dd>${escapeHtml(guide.scope ?? "system-wide")}</dd></div>
    <div><dt>Enforcement</dt><dd>${guide.enforcement ? "Required" : "Recommended"}</dd></div>
    ${guide.note ? `<div><dt>Note</dt><dd>${escapeHtml(guide.note)}</dd></div>` : ""}
  </dl>
</section>`;

  return {
    kind: "pattern",
    group: "patterns",
    slug,
    title,
    description,
    heroLede,
    dataPage: `patterns-${slug}`,
    output: `catalog/patterns/${slug}.html`,
   source,
    ...(guide?.sizeRelations ? { sizeRelations: guide.sizeRelations } : {}),
    preview: null,
    sections: {
      html: [
        catalogPlayground?.sectionHtml,
        overview,
        renderVariants(guide.variants),
        renderMotion(guide.motion),
      ].filter(Boolean).join("\n\n"),
      ...(catalogHead ? { head: catalogHead } : {}),
      ...(catalogExamples !== "" ? { examples: catalogExamples } : {}),
    },
    toc: "auto",
    metaTags: [
      `id: patterns-${slug}`,
      file,
      ...(Array.isArray(guide.references) ? guide.references : []),
    ],
  };
}
