import { normalizePatternAppearance, forwardPatternAppearance } from "../pattern-appearance.mjs";
import {
  initCatalogBrandOrbit,
  renderCatalogBrand,
} from "../../../catalog/assets/js/catalog-brand.js";
import { resolveSubscribeComposition } from "../subscribe/subscribe-composition.mjs";
import wordmarkExample from "./footer-wordmark.example.json" with { type: "json" };
import { renderTextCompositionMarkup } from "../text-composition/text-composition.mjs";

import { FOOTER_REGIONS, normalizePatternChildSlots } from "../content-slot-controls.mjs";

export const FOOTER_PREVIEW_STATE_VERSION = 14;
// The Directory is an ordered column tree. The first Brand item owns its linked
// lockup and slogan; a later Brand description remains an independent item.
// Social content, link groups, and the newsletter remain independent peers.
export const FOOTER_DIRECTORY_COLUMN_MAX = 5;
export const FOOTER_DIRECTORY_COLUMN_BLOCK_MAX = 6;
export const FOOTER_DIRECTORY_COLUMN_SIZES = ["content", "160", "200", "240", "320"];
export const FOOTER_DIRECTORY_LIST_HEIGHTS = ["240", "320", "400", "480", "600"];
export const FOOTER_DIRECTORY_LIST_HEIGHT_DEFAULT = "320";

export const FOOTER_REGIONS_DEFAULT = "directory baseline";
const DIRECTORY_COLUMN_SIZES = new Set(FOOTER_DIRECTORY_COLUMN_SIZES);
const DIRECTORY_LIST_HEIGHTS = new Set(FOOTER_DIRECTORY_LIST_HEIGHTS);
const BASELINE_LAYOUTS = new Set(["start", "end", "center", "space-between"]);
const BASELINE_TYPES = new Set(["brand", "icon", "link", "text"]);
const BASELINE_ITEM_COUNT_MIN = 1;
const BASELINE_ITEM_COUNT_MAX = 6;
const DIRECTORY_BLOCK_TYPES = new Set(["brand", "description", "social", "subscribe", "link-group"]);
const SIZES = new Set(["14", "16", "18"]);
const SURFACES = new Set(["transparent", "outlined"]);
const SHAPES = new Set(["round"]);
const BOOLS = new Set(["true", "false"]);

export const ICON_ASSETS = {
  github: {
    label: "GitHub",
    viewBox: "0 0 98 96",
    href: "../assets/icons/github-mark.svg#github-mark",
  },
  linkedin: {
    label: "LinkedIn",
    viewBox: "0 0 40 40",
    href: "../assets/icons/linkedin-bug.svg#linkedin-mark",
  },
  threads: {
    label: "Threads",
    viewBox: "0 0 24 24",
    href: "../assets/icons/threads.svg#threads-mark",
  },
  instagram: {
    label: "Instagram",
    viewBox: "0 0 24 24",
    href: "../assets/icons/instagram.svg#instagram-mark",
  },
};

const LINK_DESTINATIONS = {
  privacy: { label: "Privacy", href: "#privacy" },
  terms: { label: "Terms", href: "#terms" },
  security: { label: "Security", href: "#security" },
  status: { label: "Status", href: "#status" },
  support: { label: "Support", href: "#support" },
};

// Baseline defaults are content slots rather than individual controls. Each
// slot owns the item count and delimited content values; the Footer styles the
// outer flex item and the typed inner collection at --spacing-16 or --spacing-8.
export const FOOTER_DEFAULT_BASELINE_SLOTS = [
  {
    key: "baseline-slot-1",
    type: "brand",
    itemCount: 1,
    variants: { name: "nanaOS", href: "/" },
  },
  {
    key: "baseline-slot-2",
    type: "text",
    itemCount: 1,
    variants: { copies: "© 2026 nanaOS. All rights reserved.", size: "14" },
  },
  {
    key: "baseline-slot-3",
    type: "icon",
    itemCount: 3,
    variants: {
      brands: "github|linkedin|threads",
      surface: "transparent",
      size: "14",
      shape: "round",
    },
  },
];

// The Directory tree. The first Brand item carries its slogan so the identity
// block owns one readable vertical rhythm. A Brand description can still be a
// separate ordered item. Social content, one ordered link-group list, and the
// newsletter remain peer columns/items.
export const FOOTER_DEFAULT_DIRECTORY = {
  columns: [
    {
      key: "directory-column-1",
      size: "content",
      blocks: [
        {
          key: "directory-column-1-block-1",
          type: "brand",
          variants: {
            name: "nanaOS",
            href: "/",
            slogan: "Beautiful enough to explore.\nExplicit enough to migrate.",
          },
        },
        {
          key: "directory-column-1-block-2",
          type: "social",
          variants: { brands: "github|linkedin|threads|instagram" },
        },
      ],
    },
    {
      key: "directory-column-2",
      size: "content",
      blocks: [
        {
          key: "directory-column-2-block-1",
          type: "link-group",
          variants: { title: "Product", links: "Components|Patterns|Tokens" },
        },
        {
          key: "directory-column-2-block-2",
          type: "link-group",
          variants: { title: "Product", links: "Recipes|Compositions|Variants" },
        },
        {
          key: "directory-column-2-block-3",
          type: "link-group",
          variants: { title: "Product", links: "Tokens|Themes|Contracts" },
        },
        {
          key: "directory-column-2-block-4",
          type: "link-group",
          variants: { title: "Product", links: "Guides|Experiments|Starter" },
        },
        {
          key: "directory-column-2-block-5",
          type: "link-group",
          variants: { title: "Company", links: "About|Contact" },
        },
      ],
    },
    {
      key: "directory-column-3",
      size: "content",
      blocks: [
        {
          key: "directory-column-3-block-1",
          type: "subscribe",
          variants: {
            label: "Design system Newsletter",
            copy: "Be the first to discover what’s next in AI-native design. Subscribe for fresh insights and nanaOS updates.",
            consent: "true",
            consentLabel: "I’d like to receive nanaOS updates by email.",
            placeholder: "you@example.com",
            button: "Subscribe",
          },
        },
      ],
    },
  ],
};

const BASELINE_DEFAULTS = {
  brand: { name: "nanaOS", href: "/" },
  icon: { brand: "github", surface: "transparent", size: "14", shape: "round", slots: "icon-only" },
  link: { destination: "terms", label: "Terms", size: "14" },
  text: { copy: "© 2026 nanaOS. All rights reserved.", size: "14" },
};

const DIRECTORY_DEFAULTS = {
  brand: {
    name: "nanaOS",
    href: "/",
    slogan: "Beautiful enough to explore.\nExplicit enough to migrate.",
  },
  description: { copy: "Beautiful enough to explore.\nExplicit enough to migrate." },
  social: { brands: "github|linkedin|threads|instagram", slots: "icon-only" },
  subscribe: {
    label: "Design system Newsletter",
    copy: "Be the first to discover what’s next in AI-native design. Subscribe for fresh insights and nanaOS updates.",
    consent: "true",
    consentLabel: "I’d like to receive nanaOS updates by email.",
    placeholder: "you@example.com",
    button: "Subscribe",
  },
  "link-group": { title: "Product", links: "Components|Patterns|Tokens" },
};

const enumValue = (value, allowed, fallback) => {
  const candidate = String(value ?? "");
  return allowed.has(candidate) ? candidate : fallback;
};

const regionsValue = (value) => {
  const listed = new Set(String(value ?? "").split(/\s+/));
  const regions = FOOTER_REGIONS.filter((region) => listed.has(region));
  return regions.length ? regions.join(" ") : FOOTER_REGIONS_DEFAULT;
};

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
})[character]);

const safeKey = (value, fallback) => {
  const key = typeof value === "string" && value.trim() ? value : fallback;
  return key.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 64) || fallback;
};

const stringValue = (value, fallback) => (
  value === undefined || value === null ? fallback : String(value)
);

const itemCountValue = (value, fallback = BASELINE_ITEM_COUNT_MIN) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(
    BASELINE_ITEM_COUNT_MIN,
    Math.min(BASELINE_ITEM_COUNT_MAX, Math.trunc(parsed)),
  );
};

const linkDestinationForLabel = (label) => {
  const normalized = String(label ?? "").trim().toLowerCase();
  return Object.entries(LINK_DESTINATIONS).find(([, target]) => (
    target.label.toLowerCase() === normalized
  ))?.[0];
};

const normalizeBaselineVariants = (type, incoming = {}) => {
  const defaults = BASELINE_DEFAULTS[type];
  if (type === "brand") {
    return {
      name: stringValue(incoming.name, defaults.name),
      href: stringValue(incoming.href, defaults.href),
    };
  }
  if (type === "icon") {
    return {
      brand: enumValue(incoming.brand, new Set(Object.keys(ICON_ASSETS)), defaults.brand),
      surface: enumValue(incoming.surface, SURFACES, defaults.surface),
      size: enumValue(incoming.size, SIZES, defaults.size),
      shape: enumValue(incoming.shape, SHAPES, defaults.shape),
      slots: normalizePatternChildSlots("asset-button", incoming.slots),
    };
  }
  if (type === "link") {
    const inferredDestination = linkDestinationForLabel(incoming.label);
    const destination = enumValue(
      incoming.destination,
      new Set(Object.keys(LINK_DESTINATIONS)),
      inferredDestination || defaults.destination,
    );
    return {
      destination,
      label: stringValue(incoming.label, LINK_DESTINATIONS[destination].label),
      size: enumValue(incoming.size, SIZES, defaults.size),
    };
  }
  return {
    copy: stringValue(incoming.copy, defaults.copy),
    size: enumValue(incoming.size, SIZES, defaults.size),
  };
};

// A delimited icon or text list gives one item per entry.
const baselineItemInput = (type, value) => (type === "icon" ? { brand: value } : { copy: value });

const splitBaselineItemInput = (type, value) => {
  const items = String(value ?? "")
    .split("|")
    .map((item) => item.trim())
    .slice(0, BASELINE_ITEM_COUNT_MAX);
  // Empty text is authored content. Keep an explicitly cleared text field as
  // one empty item; otherwise normalization silently restores the default copy.
  return (type === "text" ? items : items.filter(Boolean))
    .map((item) => baselineItemInput(type, item));
};

const baselineItemInputs = (type, incomingVariants) => {
  if (type === "brand" && (
    typeof incomingVariants.names === "string"
    || typeof incomingVariants.hrefs === "string"
  )) {
    const names = String(incomingVariants.names || "")
      .split("|")
      .map((name) => name.trim())
      .filter(Boolean);
    const hrefs = String(incomingVariants.hrefs || "")
      .split("|")
      .map((href) => href.trim())
      .filter(Boolean);
    const length = Math.min(
      BASELINE_ITEM_COUNT_MAX,
      Math.max(names.length, hrefs.length),
    );
    return Array.from({ length }, (_, index) => ({
      name: names[index],
      href: hrefs[index],
    }));
  }
  if (type === "icon" && typeof incomingVariants.brands === "string") {
    return splitBaselineItemInput(type, incomingVariants.brands);
  }
  if (type === "link" && (
    typeof incomingVariants.destinations === "string"
    || typeof incomingVariants.labels === "string"
  )) {
    const destinations = String(incomingVariants.destinations || "")
      .split("|")
      .map((destination) => destination.trim())
      .filter(Boolean);
    const labels = String(incomingVariants.labels || "")
      .split("|")
      .map((label) => label.trim())
      .filter(Boolean);
    const length = Math.min(
      BASELINE_ITEM_COUNT_MAX,
      Math.max(destinations.length, labels.length),
    );
    return Array.from({ length }, (_, index) => ({
      destination: destinations[index],
      label: labels[index],
    }));
  }
  if (type === "text" && typeof incomingVariants.copies === "string") {
    return splitBaselineItemInput(type, incomingVariants.copies);
  }
  return null;
};

const normalizeDirectoryVariants = (type, incoming = {}) => {
  const defaults = DIRECTORY_DEFAULTS[type];
  if (type === "brand") {
    return {
      name: stringValue(incoming.name, defaults.name),
      href: stringValue(incoming.href, defaults.href),
      slogan: stringValue(incoming.slogan, defaults.slogan),
    };
  }
  if (type === "description") {
    return {
      copy: stringValue(incoming.copy, defaults.copy),
    };
  }
  if (type === "social") {
    return {
      brands: stringValue(incoming.brands, defaults.brands),
      slots: normalizePatternChildSlots("asset-button", incoming.slots),
    };
  }
  if (type === "subscribe") {
    return {
      label: stringValue(incoming.label, defaults.label),
      copy: stringValue(incoming.copy, defaults.copy),
      consent: enumValue(incoming.consent, BOOLS, defaults.consent),
      consentLabel: stringValue(incoming.consentLabel, defaults.consentLabel),
      placeholder: stringValue(incoming.placeholder, defaults.placeholder),
      button: stringValue(incoming.button, defaults.button),
    };
  }
  return {
    title: stringValue(incoming.title, defaults.title),
    links: stringValue(incoming.links, defaults.links),
  };
};

// An item is one entry of the slot's delimited lists, or the slot's own
// variants when it lists none. Its key comes from the slot key, which is
// already safe, and keeps the 64-character cap of every key.
const normalizeBaselineItem = (type, item, index, slotKey, fallbackVariants) => {
  const flattenedVariants = {
    ...fallbackVariants,
    ...item,
  };
  if (type === "link" && item.destination === undefined && item.label !== undefined) {
    flattenedVariants.destination = linkDestinationForLabel(item.label);
  }
  return {
    key: `${slotKey}-item-${index + 1}`.slice(0, 64),
    variants: normalizeBaselineVariants(type, flattenedVariants),
  };
};

const baselineGroupVariants = (type, items) => {
  const first = items[0]?.variants || BASELINE_DEFAULTS[type];
  if (type === "brand") {
    return {
      names: items.map(({ variants }) => variants.name).join("|"),
      hrefs: items.map(({ variants }) => variants.href).join("|"),
    };
  }
  if (type === "icon") {
    return {
      brands: items.map(({ variants }) => variants.brand).join("|"),
      surface: first.surface,
      size: first.size,
      shape: first.shape,
      slots: first.slots,
    };
  }
  if (type === "link") {
    return {
      destinations: items.map(({ variants }) => variants.destination).join("|"),
      labels: items.map(({ variants }) => variants.label).join("|"),
      size: first.size,
    };
  }
  return {
    copies: items.map(({ variants }) => variants.copy).join("|"),
    size: first.size,
  };
};

const normalizeBaselineSlot = (slot, index) => {
  const source = slot && typeof slot === "object" ? slot : {};
  const type = enumValue(source.type, BASELINE_TYPES, "icon");
  const incomingVariants = source.variants && typeof source.variants === "object"
    ? source.variants
    : {};
  const slotKey = safeKey(source.key, `baseline-slot-${index + 1}`);
  const groupVariants = normalizeBaselineVariants(type, incomingVariants);
  const rawItems = baselineItemInputs(type, incomingVariants);
  const itemCount = itemCountValue(source.itemCount ?? rawItems?.length ?? 1);
  const itemSources = rawItems?.length ? rawItems : [groupVariants];
  const items = Array.from({ length: itemCount }, (_, itemIndex) => normalizeBaselineItem(
    type,
    itemSources[itemIndex] ?? itemSources[itemSources.length - 1],
    itemIndex,
    slotKey,
    groupVariants,
  ));
  return {
    key: slotKey,
    type,
    itemCount: items.length,
    variants: baselineGroupVariants(type, items),
    items,
  };
};

const normalizeDirectoryBlock = (block, columnIndex, index) => {
  const source = block && typeof block === "object" ? block : {};
  const type = enumValue(source.type, DIRECTORY_BLOCK_TYPES, "link-group");
  const variants = source.variants && typeof source.variants === "object" ? source.variants : {};
  return {
    key: safeKey(source.key, `directory-column-${columnIndex + 1}-block-${index + 1}`),
    type,
    variants: normalizeDirectoryVariants(type, variants),
  };
};

// A column owns a size and its ordered, typed blocks.
const normalizeDirectoryColumn = (column, index) => {
  const source = column && typeof column === "object" ? column : {};
  const blocks = Array.isArray(source.blocks) ? source.blocks : [];
  return {
    key: safeKey(source.key, `directory-column-${index + 1}`),
    size: enumValue(source.size, DIRECTORY_COLUMN_SIZES, "content"),
    blocks: blocks
      .slice(0, FOOTER_DIRECTORY_COLUMN_BLOCK_MAX)
      .map((block, blockIndex) => normalizeDirectoryBlock(block, index, blockIndex)),
  };
};

const normalizeDirectoryTree = (tree) => {
  const source = tree && typeof tree === "object" ? tree : {};
  // An empty column renders nothing, so it is dropped rather than kept as a
  // phantom gutter the author never asked for.
  const columns = (Array.isArray(source.columns) ? source.columns : [])
    .slice(0, FOOTER_DIRECTORY_COLUMN_MAX)
    .map((column, index) => normalizeDirectoryColumn(column, index))
    .filter((column) => column.blocks.length);
  return { columns };
};

const normalizeDirectory = (source) => normalizeDirectoryTree(
  source.directory && typeof source.directory === "object" ? source.directory : FOOTER_DEFAULT_DIRECTORY,
);

export function normalizeFooterPreviewState(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  if (source.version !== undefined && Number(source.version) !== FOOTER_PREVIEW_STATE_VERSION) {
    throw new TypeError(`Unsupported Footer preview state version: ${source.version}`);
  }

  const rawBaselineSlots = Array.isArray(source.baselineSlots)
    ? source.baselineSlots.slice(0, 8)
    : FOOTER_DEFAULT_BASELINE_SLOTS;

  return {
    version: FOOTER_PREVIEW_STATE_VERSION,
    appearance: normalizePatternAppearance(source.appearance),
    revision: Number.isSafeInteger(source.revision) && source.revision >= 0
      ? source.revision
      : 0,
    regions: regionsValue(source.regions),
    baselineLayout: enumValue(source.baselineLayout, BASELINE_LAYOUTS, "center"),
    leadingDivider: enumValue(source.leadingDivider, BOOLS, "false"),
    background: enumValue(source.background, BOOLS, "false"),
    directoryListHeight: enumValue(source.directoryListHeight, DIRECTORY_LIST_HEIGHTS, FOOTER_DIRECTORY_LIST_HEIGHT_DEFAULT),
    baselineSlots: rawBaselineSlots.map(normalizeBaselineSlot),
    directory: normalizeDirectory(source),
    theme: enumValue(source.theme, new Set(["light", "dark"]), "light"),
  };
}

const iconMarkup = (brand) => {
  const asset = ICON_ASSETS[brand] || ICON_ASSETS.github;
  return `<svg viewBox="${asset.viewBox}" fill="currentColor" focusable="false"><use href="${asset.href}"></use></svg>`;
};

// A brand mark alone fills Button's icon-only insertion point; beside a label it
// fills the start insertion point.
const assetIconSlot = (slots) => (slots === "icon-only" ? "icon-only" : "start");

const linkMarkup = (label, destination, size = "14", slotKey = "", itemKey = "", itemIndex = 0) => {
  const target = LINK_DESTINATIONS[destination] || LINK_DESTINATIONS.terms;
  const resolvedLabel = label || target.label;
  const slotAttribute = slotKey ? ` data-footer-slot-key="${escapeHtml(slotKey)}"` : "";
  const itemAttribute = itemKey ? ` data-footer-item-key="${escapeHtml(itemKey)}"` : "";
  return `<n-button slots="label" class="footer__baseline-item typography-label-${escapeHtml(size)}" as="a" surface="link" size="${escapeHtml(size)}" href="${target.href}"${slotAttribute}${itemAttribute} data-item-index="${itemIndex + 1}"><span class="button__label typography-label-${escapeHtml(size)}"${itemAttribute}>${escapeHtml(resolvedLabel)}</span></n-button>`;
};

const baselineSlotItemMarkup = (slot, item, index) => {
  const slotKey = escapeHtml(slot.key);
  const itemKey = escapeHtml(item.key);
  const variants = item.variants;
  if (slot.type === "brand") {
    return `<div class="footer__baseline-item footer__baseline-brand" data-footer-slot-key="${slotKey}" data-footer-item-key="${itemKey}" data-item-index="${index + 1}">${renderCatalogBrand({ className: "catalog-brand footer__baseline-brand-link", href: variants.href, ariaLabel: `${variants.name} home`, idPrefix: `footer-${slot.key}-${item.key}`, name: variants.name, showVersion: false })}</div>`;
  }
  if (slot.type === "icon") {
    const asset = ICON_ASSETS[variants.brand] || ICON_ASSETS.github;
    return `<n-button class="footer__baseline-item" as="a" surface="${escapeHtml(variants.surface)}" size="${escapeHtml(variants.size)}" shape="${escapeHtml(variants.shape)}" slots="${escapeHtml(variants.slots)}" label="${escapeHtml(asset.label)}" href="#${escapeHtml(variants.brand)}" aria-label="${escapeHtml(asset.label)}" data-footer-slot-key="${slotKey}" data-footer-item-key="${itemKey}" data-item-index="${index + 1}"><span slot="${assetIconSlot(variants.slots)}" class="button__icon" data-footer-item-key="${itemKey}" aria-hidden="true">${iconMarkup(variants.brand)}</span></n-button>`;
  }
  if (slot.type === "link") {
    return linkMarkup(variants.label, variants.destination, variants.size, slot.key, item.key, index);
  }
  return `<span class="footer__baseline-item typography-label-${escapeHtml(variants.size)}" data-footer-slot-key="${slotKey}" data-footer-item-key="${itemKey}" data-item-index="${index + 1}">${escapeHtml(variants.copy)}</span>`;
};

const baselineSlotMarkup = (slot) => {
  const type = escapeHtml(slot.type);
  const itemCount = String(slot.itemCount);
  const items = slot.items
    .map((item, index) => baselineSlotItemMarkup(slot, item, index))
    .join("");
  return `<div class="footer__baseline-slot" data-slot-type="${type}" data-item-count="${itemCount}"><div class="footer__baseline-items" data-item-count="${itemCount}">${items}</div></div>`;
};

const linkGroupLinks = (value) => String(value || "")
  .split("|")
  .map((label) => label.trim())
  .filter(Boolean)
  .slice(0, 6);

const linkGroupLinkMarkup = (label) => {
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `<n-button slots="label" as="a" surface="link" size="14" href="#${escapeHtml(slug || "destination")}"><span class="button__label">${escapeHtml(label)}</span></n-button>`;
};

const socialBrands = (value) => String(value || "")
  .split("|")
  .map((brand) => brand.trim().toLowerCase())
  .filter((brand) => ICON_ASSETS[brand])
  .slice(0, 6);

const socialMarkup = (brands, slotKey, slots = "icon-only") => socialBrands(brands)
  .map((brand) => {
    const asset = ICON_ASSETS[brand];
    return `<n-button class="footer__directory-social-link" as="a" surface="transparent" size="14" shape="round" slots="${escapeHtml(slots)}" label="${escapeHtml(asset.label)}" href="#${escapeHtml(brand)}" aria-label="${escapeHtml(asset.label)}"><span slot="${assetIconSlot(slots)}" class="button__icon" data-footer-slot-key="${escapeHtml(slotKey)}" aria-hidden="true">${iconMarkup(brand)}</span></n-button>`;
  })
  .join("");

const directoryBrandSloganMarkup = (copy) => {
  const slogan = String(copy || "");
  return slogan.trim()
    ? `<p class="footer__brand-slogan typography-body-14">${escapeHtml(slogan)}</p>`
    : "";
};

const directoryContextBlockMarkup = (slot) => {
  const key = escapeHtml(slot.key);
  const variants = slot.variants;
  if (slot.type === "description") {
    return `<p class="footer__directory-slot footer__brand-description typography-body-14" data-footer-slot-key="${key}">${escapeHtml(variants.copy)}</p>`;
  }
  if (slot.type === "social") {
    return `<nav class="footer__directory-slot footer__directory-social" data-footer-slot-key="${key}" aria-label="Social links"><div class="footer__social-links">${socialMarkup(variants.brands, slot.key, variants.slots)}</div></nav>`;
  }
  if (slot.type === "subscribe") {
    const consent = variants.consent === "true";
    const compositionMarkup = renderTextCompositionMarkup(resolveSubscribeComposition("14"), {
      copy: {
        headline: variants.label,
        body: variants.copy,
        consent: variants.consentLabel,
      },
      hiddenSlots: consent ? [] : ["consent"],
    });
    return `<div class="footer__directory-slot footer__subscription" data-footer-slot-key="${key}"><n-subscribe layout="inline" size="14"${consent ? "" : ' consent="false"'} placeholder="${escapeHtml(variants.placeholder)}" consent-label="${escapeHtml(variants.consentLabel)}" submit-label="${escapeHtml(variants.button)}">${compositionMarkup}</n-subscribe></div>`;
  }
  return `<div class="footer__directory-slot footer__brand" data-footer-slot-key="${key}">${renderCatalogBrand({ className: "catalog-brand footer__directory-brand", href: variants.href, ariaLabel: `${variants.name} home`, idPrefix: `footer-${slot.key}`, name: variants.name })}${directoryBrandSloganMarkup(variants.slogan)}</div>`;
};

const directoryGroupMarkup = (group) => {
  const key = escapeHtml(group.key);
  const links = linkGroupLinks(group.variants.links);
  const title = group.variants.title || "Links";
  return `<section class="footer__directory-slot footer__directory-slot--link-group" data-footer-slot-key="${key}"><h3 class="footer__column-title typography-label-14">${escapeHtml(title)}</h3><nav class="footer__column-links" aria-label="${escapeHtml(title)} footer links">${links.map(linkGroupLinkMarkup).join("")}</nav></section>`;
};

const directoryBlockMarkup = (block) => (
  block.type === "link-group" ? directoryGroupMarkup(block) : directoryContextBlockMarkup(block)
);

// A rendered column carries no placement metadata: its position is its place in
// the ordered array, so nothing in the DOM can disagree with the tree that
// produced it. Multiple link groups stay one authored column and become one
// CSS multi-column list; its height controls when the next visual column starts.
const isDirectoryListColumn = (column) => (
  column.blocks.length > 1
  && column.blocks.every(({ type }) => type === "link-group")
);

const directoryColumnMarkup = (column, index) => {
  const isListColumn = isDirectoryListColumn(column);
  const blocksMarkup = column.blocks.map(directoryBlockMarkup).join("");
  const contentMarkup = isListColumn
    ? `<div class="footer__directory-list" data-footer-directory-list>${blocksMarkup}</div>`
    : blocksMarkup;
  const listAttribute = isListColumn ? " data-directory-list-column" : "";
  return `<div class="footer__column" data-column-size="${escapeHtml(column.size)}"${listAttribute} data-footer-column-key="${escapeHtml(column.key)}" data-footer-column-number="${index + 1}">${contentMarkup}</div>`;
};

const baselineMarkup = (state) => {
  const slots = state.baselineSlots.map(baselineSlotMarkup).join("");
  return `<div class="footer__baseline">${slots}</div>`;
};

// The wordmark is the product's outline SVG; the catalog shows
// nanaOS outlined from static Geist Bold. It repeats the product's own name
// as decoration, so it is hidden from assistive technology.
const wordmarkMarkup = () => `<div class="footer__wordmark" aria-hidden="true"><svg viewBox="${wordmarkExample.viewBox}" focusable="false"><path d="${wordmarkExample.d}"/></svg></div>`;

// Every authored column participates in one content-sized run. A content item
// is not inherently a lead; the first column is simply the first column.
const directoryMarkup = (state) => {
  const { columns } = state.directory;
  if (!columns.length) return "";
  return `<div class="footer__body"><div class="footer__columns">${columns.map(directoryColumnMarkup).join("")}</div></div>`;
};

export function renderFooterPreviewMarkup(input, { mode = "inline", assetBaseUrl } = {}) {
  const state = normalizeFooterPreviewState(input);
  const regions = state.regions.split(" ");
  const hasDirectory = regions.includes("directory");
  const hasBaseline = regions.includes("baseline");
  const wordmark = regions.includes("wordmark") ? wordmarkMarkup() : "";
  const background = state.background === "true" ? " data-background" : "";
  const leadingDivider = state.leadingDivider === "true" ? ' data-leading-divider="true"' : "";
  const body = hasDirectory ? directoryMarkup(state).replaceAll("<n-subscribe ", `<n-subscribe appearance="${state.appearance}" `) : "";
  const baseline = hasBaseline ? baselineMarkup(state) : "";
  const directoryItemCount = state.directory.columns.reduce((total, column) => total + column.blocks.length, 0);
  const baselineAttributes = hasBaseline
    ? ` data-baseline-layout="${state.baselineLayout}" data-footer-baseline-slot-count="${state.baselineSlots.length}"`
    : "";
  const directoryAttributes = hasDirectory
    ? ` data-directory-list-height="${state.directoryListHeight}" data-footer-directory-column-count="${state.directory.columns.length}" data-footer-directory-item-count="${directoryItemCount}"`
    : "";
  const markup = forwardPatternAppearance(`<footer class="footer" data-appearance="${state.appearance}" data-regions="${state.regions}"${baselineAttributes}${directoryAttributes}${leadingDivider}${background} data-footer-preview-mode="${escapeHtml(mode)}" aria-label="Footer preview">${body}${wordmark}${baseline}</footer>`, state.appearance);
  const hostedMarkup = `<n-footer data-pattern-adopt>${markup}</n-footer>`;
  return assetBaseUrl
    ? hostedMarkup.replaceAll('href="../assets/icons/', `href="${escapeHtml(String(assetBaseUrl).replace(/\/$/, ""))}/`)
    : hostedMarkup;
}

export function mountFooterPreview(root, input, options = {}) {
  if (!root) throw new TypeError("Footer preview requires a mount root");
  const previous = root.__footerPreviewDisposer;
  previous?.();
  root.innerHTML = renderFooterPreviewMarkup(input, options);
  const disposeLayout = mountFooterPreviewLayout(root);
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    disposeLayout();
    if (root.__footerPreviewDisposer === dispose) {
      root.__footerPreviewDisposer = null;
      root.innerHTML = "";
    }
  };
  root.__footerPreviewDisposer = dispose;
  root.dataset.footerPreviewRuntime = "true";
  return dispose;
}

/**
 * Mount Footer preview-only brand behavior and return a disposer for rerenders.
 */
export function mountFooterPreviewLayout(root) {
  const previous = root?.__footerPreviewLayoutDisposer;
  previous?.();

  if (root) initCatalogBrandOrbit(root);

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (root?.__footerPreviewLayoutDisposer === dispose) {
      root.__footerPreviewLayoutDisposer = null;
    }
  };
  if (root) root.__footerPreviewLayoutDisposer = dispose;
  return dispose;
}
