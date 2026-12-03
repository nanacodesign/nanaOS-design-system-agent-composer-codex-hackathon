import { mountSearch, renderSearch } from "../search/search.mjs";
import { resolveTextCompositionSize } from "../../capabilities/text-composition-size.mjs";
import { createTextCompositionRecordFromAddress, renderTextCompositionMarkup } from "../text-composition/text-composition.mjs";

// Component bundles (n-selection-list, n-composer) and source Pattern modules
// may contain distinct copies of this module. The panel carries its active
// disposer under a global symbol, so the latest mount from any copy owns it.
const ACTIVE_MOUNT = Symbol.for("nanaos.selection-list.mount.v1");
const noop = () => {};
const sizes = ["14", "16", "18"];
const sizeTemplate = "{{size}}";
let nextDescriptionId = 0;
const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
// An omitted size stays omitted: rows, titles and copy then read the
// nearest size context in CSS. A catalog {{size}} template passes through.
const normalizeSize = value => value == null || value === "" ? undefined : sizes.includes(String(value)) || value === sizeTemplate ? String(value) : "16";

// Selection panels expose only the presentation choices they need. List and
// Radio retain their own broader APIs outside this pattern.
const presentationValues = {
  appearance: ["neutral", "brand"],
  surface: ["outlined", "elevated", "transparent"],
  borderRadius: ["0", "8", "16", "24", "32"],
  // Frame only; rows always fill the panel and never receive a width.
  width: ["full", "content", "240", "320", "400", "480"],
  // Which title anatomy renders: a public label-only Tag in the band, or direct dim1 text.
  titleKind: ["tag", "text"],
  // How a row's one copy line ends: it wraps, or keeps to one line and ends in
  // an ellipsis or a fade (Scroll Edge text edge).
  truncate: ["none", "ellipsis", "fade"],
};
// Every Scroll Area segment receives the exact public Scroll Area literal.
const maxBlockValues = ["240", "320", "400", "480", "600", "none"];
const rowAttributes = {
  appearance: "appearance", size: "size", truncate: "data-truncate",
  startIcon: "data-start-icon", endIcon: "data-end-icon",
};
// Keep Radio List's own presentation. These generic row axes cannot be
// introduced by helper hooks or later edits inside this selection panel.
const fixedRadioAttributes = {
  compact: null, choice: null, emphasis: null, accessory: null,
  "start-accessory-vertical-align": null, "end-accessory-vertical-align": null,
  width: null, "divider-style": null, "reorder-handle": null,
  "border-radius": null, slots: null, truncate: null,
};
const fixedPresentationData = ["data-compact", "data-choice", "data-emphasis", "data-accessory", "data-start-accessory-vertical-align", "data-end-accessory-vertical-align", "data-width", "data-divider-style", "data-reorder-handle"];
const reservedRowAttributes = [...Object.values(rowAttributes), ...Object.keys(fixedRadioAttributes), ...fixedPresentationData];
const booleanProps = new Set(["startIcon", "endIcon", "stickyTitles"]);
export const SELECTION_LIST_DIVIDER_DEFAULT = true;
export const SELECTION_LIST_DEFAULTS = Object.freeze({
  appearance: "neutral", surface: "outlined", size: "16", borderRadius: "16", truncate: "none", startIcon: true, endIcon: true,
  width: "full", stickyTitles: true, titleKind: "tag",
});

export function normalizeSelectionListPresentation(options = {}) {
  const result = {...SELECTION_LIST_DEFAULTS, size:normalizeSize(options.size)};
  for (const [name,values] of Object.entries(presentationValues)) result[name] = values.includes(String(options[name])) ? String(options[name]) : result[name];
  for (const name of booleanProps) if (typeof options[name] === "boolean") result[name] = options[name];
  return result;
}

function presentationAttributes(presentation, {inherited} = {}) {
  const attributes = Object.fromEntries(Object.entries(rowAttributes).map(([name,attribute]) => [attribute, booleanProps.has(name) ? String(presentation[name]) : presentation[name]]));
  if (inherited) {
    attributes["data-selection-list-row"] = "";
    attributes["data-selection-list-inherit"] = Object.keys(rowAttributes).filter(name => inherited._selectionListInherited || inherited[name] === undefined).join(" ");
  }
  return renderAttributes(attributes);
}

// stickyTitles is a presence hook like data-divider; every other axis keeps its literal.
function panelPresentationAttributes(presentation) {
  return renderAttributes(Object.fromEntries(Object.entries(presentation).filter(([,value]) => value !== undefined).map(([name,value]) => [dataAttribute(name),name === "stickyTitles" ? value === true : String(value)])));
}

function renderAttributes(attributes = {}, reserved = []) {
  return Object.entries(attributes).filter(([name, value]) => /^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/.test(name) && !reserved.includes(name) && value !== false && value != null)
    .map(([name, value]) => value === true ? ` ${name}` : ` ${name}="${escape(value)}"`).join("");
}

function renderSearchField(options, size) {
  const field = renderSearch({
    size: size === sizeTemplate ? "16" : size,
    border: options.border === true,
    shape: options.shape ?? "rectangle",
    expandable: options.expandable === true,
    label: String(options.label ?? "").trim() ? options.label : "Search",
    placeholder: options.placeholder ?? "Search",
    value: options.value ?? "",
  });
  return size === sizeTemplate ? field.replaceAll('size="16"', `size="${sizeTemplate}"`) : field;
}

const when = (condition, markup) => /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(String(condition ?? "")) ? `{{#${condition}}}${markup}{{/${condition}}}` : markup;

function slotHasContent(slot) {
  if (slot.type === "search") return true;
  if (slot.type === "group-selection") return slot.body !== undefined || Boolean(String(slot.title ?? "").trim()) || Boolean(slot.items?.length);
  return Boolean(String(slot.body ?? "").trim()) || Boolean(String(slot.title ?? "").trim()) || Boolean(slot.item) || Boolean(slot.items?.length);
}

// One accessible group name for both slot types: label, then the visible title, then the type word.
const slotLabel = slot => [slot.label, slot.title].find(value => String(value ?? "").trim()) ?? (slot.type === "group-selection" ? "Options" : "Actions");

function renderSlot(slot, index, presentation) {
  const {size} = presentation;
  const attributes = renderAttributes(slot.attributes, ["class","data-selection-list-section","data-selection-list-slot-index","data-selection-list-boundary"]);
  const common = `class="selection-list__section selection-list__${slot.type}${slot.attributes?.class ? ` ${escape(slot.attributes.class)}` : ""}" data-selection-list-section="${slot.type}" data-selection-list-slot-index="${index}" data-selection-list-boundary="${slot._divider ? "true" : "false"}"${attributes}`;
  if (slot.type === "search") return `<section ${common}>${renderSearchField(slot,size)}</section>`;
  const heading = String(slot.title ?? "").trim() ? renderSelectionListHeading(slot.title,size,{kind:presentation.titleKind}) : "";
  if (slot.type === "single-selection") {
    const body = slot.body ?? renderSelectionListActions(slot.items ?? (slot.item ? [slot.item] : []), {...presentation,_selectionListInherited:true,label:slotLabel(slot),attributes:slot.listAttributes});
    return `<section ${common}>${heading}<div class="selection-list__single-body${slot.bodyAttributes?.class ? ` ${escape(slot.bodyAttributes.class)}` : ""}" data-selection-list-single-body${renderAttributes(slot.bodyAttributes,["class","data-selection-list-single-body"])}>${body}</div></section>`;
  }
  const body = slot.body ?? renderSelectionListOptions(slot.items ?? [], {...presentation,_selectionListInherited:true,label:slotLabel(slot),value:slot.value,name:slot.name,attributes:slot.groupAttributes});
  return `<section ${common}>${heading}<div class="selection-list__body${slot.bodyAttributes?.class ? ` ${escape(slot.bodyAttributes.class)}` : ""}" data-selection-list-body${renderAttributes(slot.bodyAttributes,["class","data-selection-list-body"])}>${body}</div></section>`;
}

function whenAny(slots, markup) {
  const present = slots.filter(slot => slot.attributes?.hidden !== true);
  if (present.some(slot => !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(String(slot.when ?? "")))) return markup;
  const conditions = [...new Set(present.map(slot => slot.when))];
  const render = index => index >= conditions.length ? "" : `{{#${conditions[index]}}}${markup}{{/${conditions[index]}}}{{^${conditions[index]}}}${render(index + 1)}{{/${conditions[index]}}}`;
  return render(0);
}

function firstPresent(slots, render) {
  const [first,...rest] = slots.filter(slot => slot.attributes?.hidden !== true);
  if (!first) return "";
  const condition = String(first.when ?? "");
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(condition) ? `{{#${condition}}}${render(first)}{{/${condition}}}{{^${condition}}}${firstPresent(rest,render)}{{/${condition}}}` : render(first);
}

/** Render ordered slots; Radio choices or an action-only body share a Scroll Area. */
export function renderSelectionList(options = {}) {
  const presentation = normalizeSelectionListPresentation(options);
  // The panel carries the size; its Search, rows, titles and copy carry none and
  // read it as their size context. A {{size}} template keeps its literal branches.
  const inner = presentation.size === sizeTemplate ? presentation : {...presentation,size:undefined};
  const divider = typeof options.divider === "boolean" ? options.divider : SELECTION_LIST_DIVIDER_DEFAULT;
  const maxBlock = maxBlockValues.includes(String(options.maxBlock)) ? String(options.maxBlock) : "240";
  // A slot after the body continues it (status or empty results), so no Divider precedes it.
  const slots = (Array.isArray(options.slots) ? options.slots : [])
    .map((slot,index) => ({...slot,_index:index}))
    .filter(slot => ["search","group-selection","single-selection"].includes(slot.type) && slotHasContent(slot))
    .map(slot => ({...slot,_divider:Object.hasOwn(slot.attributes ?? {}, "data-selection-list-after-body") ? false : divider}));
  const hasOptions = slots.some(slot => slot.type === "group-selection");
  const isScrollable = slot => slot.type === "group-selection" || (!hasOptions && slot.type === "single-selection"
    && !Object.hasOwn(slot.attributes ?? {}, "data-selection-list-footer")
    && !Object.hasOwn(slot.attributes ?? {}, "data-selection-list-after-body"));
  const boundary = slot => `<div class="selection-list__boundary${slot._divider ? " selection-list__boundary--divider" : ""}" data-selection-list-boundary-before="${slot._index}"${slot.attributes?.hidden === true ? " hidden" : ""}>${slot._divider ? `<n-divider divider-style="solid" data-selection-list-divider data-selection-list-divider-before="${slot._index}"></n-divider>` : ""}</div>`;
  const parts = [];
  let cursor = 0;
  while (cursor < slots.length) {
    const slot = slots[cursor];
    const before = whenAny(slots.slice(0,cursor),boundary(slot));
    if (!isScrollable(slot)) {
      parts.push(when(slot.when, before + renderSlot(slot,slot._index,inner)));
      cursor++;
      continue;
    }
    const group = [];
    const first = cursor;
    while (cursor < slots.length && isScrollable(slots[cursor])) {
      const member = slots[cursor];
      group.push(when(member.when, whenAny(slots.slice(first,cursor),boundary(member)) + renderSlot(member,member._index,inner)));
      cursor++;
    }
    const members = slots.slice(first,cursor);
    const leading = firstPresent(members,member => whenAny(slots.slice(0,first),boundary(member)));
    const scrollLabel = [...new Set(members.map(member => String(slotLabel(member)).trim()))].join(", ");
    const scroll = `<n-scroll-area surface="transparent" max-block="${maxBlock}"${options.edgeFade === false ? "" : " edge-fade"} label="${escape(scrollLabel)}" data-selection-list-scroll${renderAttributes(options.scrollAttributes,["surface","inset","max-block","edge-fade","label","data-selection-list-scroll"])}><div class="selection-list__scroll-content">${group.join("")}</div></n-scroll-area>`;
    parts.push(leading + whenAny(members,scroll));
  }
  const className = `selection-list${options.className ? ` ${options.className}` : ""}`;
  const presentationData = Object.keys(presentation).map(dataAttribute);
  const panel = `<div class="${escape(className)}" data-selection-list-frame data-selection-list${panelPresentationAttributes(presentation)}${divider ? " data-divider" : ""}${options.edgeFade === false ? ' data-edge-fade="false"' : ""}${renderAttributes(options.attributes,["class","data-selection-list","data-selection-list-frame","data-divider","data-edge-fade",...presentationData,...fixedPresentationData])}>${parts.join("")}</div>`;
  return panel;
}

/** The title band for one product-owned group; its body size follows the list size, including {{size}} templates.
 * kind tag (the default) holds one public label-only dim1 Tag at that size; text holds direct dim1 text.
 * An omitted size bakes nothing: the title and its Tag read the list's size context. */
export function renderSelectionListHeading(label, size, {kind = SELECTION_LIST_DEFAULTS.titleKind} = {}) {
  const bodySize = normalizeSize(size);
  const text = escape(label);
  const content = (presentationValues.titleKind.includes(kind) ? kind : SELECTION_LIST_DEFAULTS.titleKind) === "tag"
    ? `<n-tag slots="label" surface="filled" emphasis="dim1" shape="rectangle"${bodySize ? ` size="${bodySize}"` : ""}>${text}</n-tag>`
    : text;
  return `<p class="selection-list__heading${bodySize ? ` typography-body-${bodySize}` : ""}">${content}</p>`;
}

/** Persistent single-value choices retain the public Radio Group contract. */
export function renderSelectionListOptions(items = [], options = {}) {
  const presentation = normalizeSelectionListPresentation(options);
  const {size} = presentation;
  const rows = items.map(item => {
    const label = item.label ?? item.value ?? "";
    const accessories = renderAccessories(item,presentation,true);
    const slot = `<span class="selection-list__option-label" data-radio-list-content>${accessories.start}${renderActionCopy({...item,label},size,"inline",true)}${accessories.end}</span>`;
    return when(item.when, `<n-radio kind="list"${presentationAttributes(presentation,{inherited:options})} value="${escape(item.value ?? label)}" label="${escape(label)}"${String(item.description ?? "").trim() ? " data-selection-list-inline-radio" : ""}${item.disabled ? " disabled" : ""}${renderAttributes(item.attributes, ["kind", ...reservedRowAttributes, "value", "label", "description", "disabled","data-selection-list-inline-radio","data-selection-list-row","data-selection-list-inherit"])}>${slot}</n-radio>`);
  }).join("");
  return `<n-radio-group kind="list"${presentationAttributes(presentation,{inherited:options})} label="${escape(String(options.label ?? "").trim() ? options.label : "Options")}" value="${escape(options.value ?? "")}"${options.name ? ` name="${escape(options.name)}"` : ""}${renderAttributes(options.attributes, ["kind", ...reservedRowAttributes, "label", "value", "name","data-selection-list-row","data-selection-list-inherit"])}>${rows}</n-radio-group>`;
}

function renderAccessories(item, presentation, radio = false) {
  const output = {start:"",end:""};
  const render = (content,side,contentSlot) => {
    if (!content) return;
    const selected = side === "start" ? presentation.startIcon : presentation.endIcon;
    const classes = "selection-list__option-icon";
    output[side] += `<span class="${classes} icon icon--symbol" data-content-slot="${contentSlot}" data-selection-list-accessory="${side}"${radio ? "" : ` slot="${side}"`} aria-hidden="true"${selected ? "" : " data-selection-list-accessory-hidden"}>${escape(content)}</span>`;
  };
  render(item.icon,"start","start-icon");
  render(item.endIcon,"end","end-icon");
  return output;
}

function resolveCopyComposition(size, layout, described) {
  const address = described ? (layout === "inline" ? "g8/body:16+body:14:dim3" : "g12/body:16/body:14:dim3") : (layout === "inline" ? "g8/body:16" : "g12/body:16");
  const gap = layout === "inline" ? { "14": "6", "16": "8", "18": "10" } : { "14": "10", "16": "12", "18": "14" };
  return resolveTextCompositionSize({ address, baseSize: "16", anchor: "body", gap }, size);
}

// A requested size bakes its type and marks the copy with data-size; omitted,
// the copy keeps the 16 address as its roles and its type follows the nearest
// size context in CSS.
function renderActionCopy(item, size, layout = "inline", radio = false) {
  const description = String(item.description ?? "").trim();
  const render = (currentSize, requested = true) => {
    const composition = resolveCopyComposition(currentSize, layout, Boolean(description));
    const record = createTextCompositionRecordFromAddress(composition.id, { copy: { body: String(item.label ?? ""), "body-2": description } });
    const markup = renderTextCompositionMarkup(record)
      .replace('class="typography-composition"', `class="selection-list__copy typography-composition"${requested ? ` data-size="${currentSize}"` : ""} data-content-slot="label"`)
      .replaceAll('class="typography-composition__line"', `class="typography-composition__line${layout === "inline" ? " selection-list__copy-line" : ""}"`)
      .replace('data-composition-slot="body"', 'data-composition-slot="body" data-selection-list-label')
      .replace('data-composition-slot="body-2"', `data-composition-slot="body-2" data-selection-list-description${radio ? ' aria-hidden="true"' : ""}`)
      .replace(/>\s+</g, "><");
    return requested ? markup : markup.replace(/ class="typography-body-\d+"/g, "");
  };
  if (size === sizeTemplate) return sizes.map(currentSize => `{{#size${currentSize}}}${render(currentSize)}{{/size${currentSize}}}`).join("");
  return sizes.includes(size) ? render(size) : render("16", false);
}

/** One row's inline copy, label then dim3 description, for a host that draws its own rows (Composer mentions).
 * An omitted size follows the nearest size context. */
export function renderSelectionListCopy(item, size) {
  return renderActionCopy(item, size, "inline");
}

/** Immediate commands use public Buttons with Radio List's shared row style. */
export function renderSelectionListActions(items = [], options = {}) {
  const presentation = normalizeSelectionListPresentation(options);
  const {size} = presentation;
  const rows = items.map(item => {
    const accessories = renderAccessories(item,presentation);
    const activeSlots = ["label", ...(item.icon && presentation.startIcon ? ["start-icon"] : []), ...(item.endIcon && presentation.endIcon ? ["end-icon"] : [])];
    const row = `<n-button kind="list" surface="transparent" shape="rectangle" type="button" slots="${activeSlots.join(" ")}"${presentationAttributes(presentation,{inherited:options})} label="${escape(item.label ?? "")}" aria-label="${escape(item.label ?? "")}"${item.description ? ` aria-description="${escape(item.description)}"` : ""}${item.disabled ? " disabled" : ""} data-selection-list-action${renderAttributes(item.attributes, ["kind", "surface", "shape", "slots", "type", "class", "label", "aria-label", "aria-description", "disabled",...reservedRowAttributes,"data-selection-list-action","data-reorder-handle","data-reorder-handle-control"])}>${accessories.start}${renderActionCopy(item, size, options.descriptionLayout)}${accessories.end}</n-button>`;
    return when(item.when,row);
  }).join("");
  return `<div class="selection-list__actions" role="group" aria-label="${escape(String(options.label ?? "").trim() ? options.label : "Actions")}"${renderAttributes(options.attributes, [...reservedRowAttributes,"class","role","surface","label","aria-label","data-selection-list-row","data-selection-list-inherit"])}>${rows}</div>`;
}

async function registerSelectionListComponents(root, disposed) {
  const registry = root.ownerDocument?.defaultView?.customElements;
  if (!registry) return;
  const imports = [];
  const needs = tag => !registry.get(tag) && root.querySelector(tag);
  if (needs("n-scroll-area")) imports.push(import("../../../packages/web-components/n-scroll-area.js"));
  if (needs("n-divider")) imports.push(import("../../../packages/web-components/n-divider.js"));
  if (needs("n-radio-group")) imports.push(import("../../../packages/web-components/n-radio-group.js"));
  if (needs("n-radio")) imports.push(import("../../../packages/web-components/n-radio.js"));
  if (needs("n-input")) imports.push(import("../../../packages/web-components/n-input.js"));
  if (needs("n-button")) imports.push(import("../../../packages/web-components/n-button.js"));
  if (needs("n-tag")) imports.push(import("../../../packages/web-components/n-tag.js"));
  const modules = await Promise.all(imports);
  if (!disposed()) modules.forEach(module => module.defineCustomElement());
}

function removeReference(input, id) {
  const ids = (input.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(value => value && value !== id);
  if (ids.length) input.setAttribute("aria-describedby",ids.join(" "));
  else input.removeAttribute("aria-describedby");
}

function releaseDescription(description, record) {
  removeReference(record.input,record.id);
  if (description.id === record.id && record.assigned) {
    if (record.originalId === null) description.removeAttribute("id");
    else description.id = record.originalId;
  }
}

function syncDescriptions(root, records) {
  const descriptions = [...root.querySelectorAll("n-radio[data-selection-list-inline-radio] [data-selection-list-description]")]
    .filter(description => description.closest("[data-selection-list]") === root);
  const present = new Set(descriptions);
  for (const [description,record] of records) {
    if (!present.has(description)) { releaseDescription(description,record); records.delete(description); }
  }
  for (const description of descriptions) {
    const input = description.closest("n-radio")?.querySelector('input[type="radio"]');
    if (!input) continue;
    let record = records.get(description);
    if (record && record.input !== input) { releaseDescription(description,record); records.delete(description); record = null; }
    if (!record) {
      const document = description.ownerDocument;
      const originalId = description.getAttribute("id");
      const duplicate = originalId && [...document.querySelectorAll("[id]")].filter(node => node.id === originalId).length > 1;
      let id = originalId;
      if (!id || duplicate) {
        do { id = `nanaos-selection-list-description-${++nextDescriptionId}`; } while (document.getElementById(id));
        description.id = id;
      }
      record = {input,id,originalId,assigned:id !== originalId};
      records.set(description,record);
    }
    const ids = (input.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (!ids.includes(record.id)) input.setAttribute("aria-describedby",[...ids,record.id].join(" "));
  }
}

function sectionVisible(section, root) {
  for (let node = section; node && node !== root; node = node.parentElement) if (node.hidden) return false;
  const body = [...section.children].find(child => child.hasAttribute("data-selection-list-single-body"));
  if (body && ((!body.children.length && !body.textContent.trim()) || (body.children.length && [...body.children].every(child => child.hidden)))) return false;
  return true;
}

function syncBoundaries(root, snapshots) {
  const sections = [...root.querySelectorAll("[data-selection-list-section]")]
    .filter(section => section.closest("[data-selection-list]") === root);
  const visible = sections.filter(section => sectionVisible(section,root));
  const indices = visible.map(section => section.getAttribute("data-selection-list-slot-index"));
  for (const boundary of root.querySelectorAll("[data-selection-list-boundary-before]")) {
    if (boundary.closest("[data-selection-list]") !== root) continue;
    if (!snapshots.has(boundary)) snapshots.set(boundary,boundary.hidden);
    const shown = indices.indexOf(boundary.getAttribute("data-selection-list-boundary-before")) > 0;
    if (boundary.hidden === shown) boundary.hidden = !shown;
  }
}

// data-surface is the public automatic surface-depth marker; the panel must
// stay transparent inside the List frame instead of creating another surface.
// Rows reserve data-width, so the frame width hook is namespaced as well.
const dataAttribute = name => name === "surface" ? "data-selection-list-surface" : name === "width" ? "data-selection-list-width" : `data-${name.replace(/[A-Z]/g,letter => `-${letter.toLowerCase()}`)}`;

function readPresentation(root) {
  const options = {};
  for (const name of Object.keys(SELECTION_LIST_DEFAULTS)) {
    const value = root.getAttribute(dataAttribute(name));
    if (value !== null) options[name] = booleanProps.has(name) ? value === "true" || value === "" : value;
  }
  return normalizeSelectionListPresentation(options);
}

// Rows never carry the panel's size: the panel is their size context.
function attributeValue(name,value) {
  return name === "size" || value === undefined ? null : String(value);
}

function syncOwnedAttribute(element, name, value, records, forced = false) {
  let attributes = records.get(element);
  if (!attributes) { attributes = new Map(); records.set(element,attributes); }
  const current = element.getAttribute(name);
  if (!attributes.has(name)) attributes.set(name,{original:current,applied:current});
  const record = attributes.get(name);
  if (!forced && current !== record.applied) return;
  if (current !== value) {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name,value);
  }
  record.applied = value;
}

function syncAccessories(container, presentation) {
  for (const element of container.querySelectorAll("[data-selection-list-accessory]")) {
    if (element.closest("[data-selection-list-row]") !== container) continue;
    const side = element.getAttribute("data-selection-list-accessory");
    const hidden = side === "start" ? !presentation.startIcon : !presentation.endIcon;
    if (element.hasAttribute("data-selection-list-accessory-hidden") !== hidden) {
      if (hidden) element.setAttribute("data-selection-list-accessory-hidden", "");
      else element.removeAttribute("data-selection-list-accessory-hidden");
    }
  }
  if (container.localName === "n-button") {
    const icons = [...container.querySelectorAll("[data-selection-list-accessory]")].filter(element => !element.hasAttribute("data-selection-list-accessory-hidden"));
    const slots = ["label",...icons.map(element => element.getAttribute("data-content-slot"))].join(" ");
    if (container.getAttribute("slots") !== slots) container.setAttribute("slots",slots);
    if ("slots" in container && container.slots !== slots) container.slots = slots;
  }
}

// A row with its own size bakes it on its copy; a row without one leaves the
// copy unsized, so its type follows the size context in CSS.
function syncCopySize(host, size) {
  for (const copy of host.querySelectorAll('.selection-list__copy')) {
    if (copy.closest('[data-selection-list-row]') !== host) continue;
    const label = copy.querySelector('[data-selection-list-label]');
    const description = copy.querySelector('[data-selection-list-description]');
    const layout = copy.querySelector('.selection-list__copy-line') ? 'inline' : 'stacked';
    const composition = resolveCopyComposition(size ?? "16", layout, Boolean(description));
    if (copy.getAttribute('data-composition-id') !== composition.id) copy.setAttribute('data-composition-id', composition.id);
    if (copy.getAttribute('data-gap') !== composition.gap) copy.setAttribute('data-gap', composition.gap);
    if (size && copy.getAttribute('data-size') !== size) copy.setAttribute('data-size', size);
    else if (!size && copy.hasAttribute('data-size')) copy.removeAttribute('data-size');
    for (const [element, readingSize] of [[label, size], [description, size && String(Number(size) - 2)]]) if (element) syncBodyClass(element, readingSize);
  }
}

function syncBodyClass(element, size) {
  const typeClass = size ? `typography-body-${size}` : null;
  for (const name of (element.getAttribute('class') ?? '').split(/\s+/)) if (/^typography-body-\d+$/.test(name) && name !== typeClass) element.classList.remove(name);
  if (typeClass && !element.classList.contains(typeClass)) element.classList.add(typeClass);
}

function syncPresentation(root, records) {
  const presentation = readPresentation(root);
  const hosts = [...root.querySelectorAll("n-radio-group, n-radio, n-button[data-selection-list-action]")]
    .filter(host => host.closest("[data-selection-list]") === root);
  for (const host of hosts) {
    if (host.localName === "n-radio" || host.localName === "n-radio-group") {
      // Component defaults remain authoritative for raw or later programmatic edits.
      const defaults = {compact:false,choice:true,emphasis:"base",accessory:"start",startAccessoryVerticalAlign:"center",endAccessoryVerticalAlign:"center",width:"full",dividerStyle:"none",reorderHandle:"none",borderRadius:undefined,slots:"",truncate:"none"};
      for (const [property,value] of Object.entries(defaults)) if (property in host && host[property] !== value) host[property] = value;
      // Generic row axes cannot be authored here: an attribute may only mirror
      // the form a reflected property writes for the component's own value, so a
      // reflected default stays put instead of being stripped and written again.
      for (const attribute of Object.keys(fixedRadioAttributes)) {
        const property = attribute.replace(/-([a-z])/g, (_match, letter) => letter.toUpperCase());
        const reflects = host.constructor.elementProperties?.get(property)?.reflect === true;
        const value = reflects ? host[property] : undefined;
        const mirrored = value === true ? "" : value === false || value === undefined || value === null ? null : String(value);
        syncOwnedAttribute(host,attribute,mirrored,records,true);
      }
    } else {
      for (const [attribute,value] of Object.entries({kind:"list",surface:"transparent",shape:"rectangle"})) syncOwnedAttribute(host,attribute,value,records,true);
    }
    const declared = host.getAttribute("data-selection-list-inherit");
    const inherited = declared === null ? null : new Set(declared.split(/\s+/).filter(Boolean));
    for (const [name,attribute] of Object.entries(rowAttributes)) {
      const owned = records.get(host)?.has(attribute);
      if (inherited?.has(name) || (!inherited && (!host.hasAttribute(attribute) || owned))) syncOwnedAttribute(host,attribute,attributeValue(name,presentation[name]),records);
    }
    const effective = normalizeSelectionListPresentation(Object.fromEntries(Object.entries(rowAttributes).map(([name,attribute]) => {
      const value = host.getAttribute(attribute);
      return [name,booleanProps.has(name) ? value === null ? presentation[name] : value === "true" : value ?? presentation[name]];
    })));
    if (host.localName !== "n-radio-group") {
      syncAccessories(host,effective);
      const ownSize = host.getAttribute("size");
      syncCopySize(host,sizes.includes(ownSize) ? ownSize : undefined);
    }
  }
  for (const divider of root.querySelectorAll("n-divider[data-selection-list-divider]")) {
    if (divider.closest("[data-selection-list]") !== root) continue;
    if (divider.getAttribute("divider-style") !== "solid") divider.setAttribute("divider-style","solid");
    divider.parentElement?.classList.add("selection-list__boundary--divider");
  }
  // Group titles and their Tags follow the live list size through its size
  // context: titles take their type in CSS, and a title Tag carries no size.
  for (const heading of root.querySelectorAll(".selection-list__heading")) {
    if (heading.closest("[data-selection-list]") !== root) continue;
    syncBodyClass(heading,undefined);
    const tag = [...heading.children].find(child => child.localName === "n-tag");
    if (tag) syncOwnedAttribute(tag,"size",null,records);
  }
  return presentation;
}

/** Mount Search and register public children, including rows added by the host. */
export function mountSelectionList(root) {
  if (!root?.querySelector) return noop;
  root[ACTIVE_MOUNT]?.();
  const ownerWindow = root.ownerDocument?.defaultView;
  if (!ownerWindow) return noop;
  let disposed = false;
  let pending = false;
  let resync = false;
  const searches = new Map();
  const descriptions = new Map();
  const boundaries = new Map();
  const presentationRecords = new Map();
  const sync = () => {
    if (disposed) return;
    syncPresentation(root,presentationRecords);
    const present = new Set([...root.querySelectorAll("[data-search-pattern]")].filter(search => search.closest("[data-selection-list]") === root));
    for (const [search, disposeSearch] of searches) {
      if (!present.has(search)) { disposeSearch(); searches.delete(search); }
    }
    for (const search of present) if (!searches.has(search)) searches.set(search, mountSearch(search));
    syncDescriptions(root,descriptions);
    syncBoundaries(root,boundaries);
    if (pending) { resync = true; return; }
    pending = true;
    registerSelectionListComponents(root, () => disposed).catch(error => {
      if (!disposed) ownerWindow.console.error("nanaOS Selection List component registration failed.", error);
    }).finally(() => {
      pending = false;
      if (resync) { resync = false; sync(); }
    });
  };
  const observer = new ownerWindow.MutationObserver(sync);
  const attributeFilter = [...new Set(["hidden",...Object.keys(SELECTION_LIST_DEFAULTS).map(dataAttribute),...Object.values(rowAttributes),...Object.keys(fixedRadioAttributes),...fixedPresentationData])];
  observer.observe(root, { childList: true, subtree: true, attributes:true, attributeFilter });
  sync();
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    searches.forEach(disposeSearch => disposeSearch());
    searches.clear();
    descriptions.forEach((record,description) => releaseDescription(description,record));
    descriptions.clear();
    boundaries.forEach((hidden,boundary) => { boundary.hidden = hidden; });
    boundaries.clear();
    presentationRecords.forEach((attributes,element) => attributes.forEach(({original,applied},name) => {
      if (element.getAttribute(name) !== applied) return;
      if (original === null) element.removeAttribute(name);
      else element.setAttribute(name,original);
    }));
    presentationRecords.clear();
    if (root[ACTIVE_MOUNT] === dispose) delete root[ACTIVE_MOUNT];
  };
  root[ACTIVE_MOUNT] = dispose;
  return dispose;
}
