import {
  MATERIAL_SYMBOLS_ICONS,
  NANAOS_ICON_CATEGORIES,
} from "./material-symbols-index.js";

const POPULAR_ICONS = [
  "search",
  "home",
  "menu",
  "settings",
  "add",
  "close",
  "check",
  "download",
  "arrow_forward",
  "arrow_upward",
  "visibility",
  "tune",
  "palette",
  "person",
  "mail",
  "info",
  "warning",
  "error",
  "auto_awesome",
  "favorite",
  "star",
  "delete",
  "edit",
  "calendar_today",
  "notifications",
  "account_circle",
  "lock",
  "upload",
  "refresh",
  "more_vert",
  "open_in_new",
  "filter_list",
  "sort",
  "chevron_left",
  "chevron_right",
  "expand_more",
];

// The Icon component's sizes. Grade and optical size are pinned in the font,
// so the browser offers fill, weight and size only.
const SIZE_TOKENS = {
  16: "var(--dimension-16)",
  20: "var(--dimension-20)",
  24: "var(--dimension-24)",
  32: "var(--dimension-32)",
  48: "var(--dimension-48)",
};

let globalPickIcon = null;

const ready = (fn) => {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fn, { once: true });
  } else {
    fn();
  }
};

const normalizeQuery = (value) => String(value || "").trim().toLowerCase();

const axisStyle = ({ fill, weight, size }) => [
  `font-size: ${SIZE_TOKENS[size] || SIZE_TOKENS[24]}`,
  `--icon-fill: var(--icon-fill-${fill === "1" ? "true" : "false"})`,
  `--icon-weight: var(--icon-weight-${weight})`,
].join("; ");

const createSymbol = (name, state, size = null) => `
  <span
    class="icon"
    aria-hidden="true"
    style="${axisStyle(state)}${size ? `; font-size: ${size}` : ""};"
  >${name}</span>
`;

function mountMaterialBrowser(root) {
  if (root.dataset.iconBrowserMounted === "true") {
    return;
  }
  root.dataset.iconBrowserMounted = "true";

  const state = {
    icon: root.dataset.initialIcon || "search",
    fill: "0",
    weight: "300",
    size: "24",
    query: "",
  };

  const form = root.querySelector("[data-icon-config]");
  const search = root.querySelector("[data-icon-search]");
  const preview = root.querySelector("[data-icon-preview]");
  const grid = root.querySelector("[data-icon-grid]");
  const count = root.querySelector("[data-icon-count]");
  const scrollTarget = root.querySelector(".material-browser__top");

  form?.querySelectorAll("[data-icon-axis]:checked").forEach((input) => {
    if (input instanceof HTMLInputElement) {
      state[input.dataset.iconAxis] = input.value;
    }
  });

  const scrollToPreview = () => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    scrollTarget?.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const pickIcon = (name, { scroll = false } = {}) => {
    if (!name) {
      return;
    }
    state.icon = name;
    render();
    if (scroll) {
      window.requestAnimationFrame(scrollToPreview);
    }
  };

  globalPickIcon = pickIcon;

  // The Live Preview page hands over the catalog page's selected glyph
  // through this event; unknown names are ignored.
  root.addEventListener("catalog:icon-pick", (event) => {
    const name = String(event.detail?.icon ?? "").trim();
    if (MATERIAL_SYMBOLS_ICONS.includes(name)) pickIcon(name);
  });

  if (search instanceof HTMLInputElement) {
    search.placeholder = `Search ${MATERIAL_SYMBOLS_ICONS.length.toLocaleString()} Material Symbols`;
  }

  const filteredIcons = () => {
    const query = normalizeQuery(state.query);
    if (!query) {
      return POPULAR_ICONS.filter((name) => MATERIAL_SYMBOLS_ICONS.includes(name));
    }

    const startsWith = [];
    const contains = [];

    for (const name of MATERIAL_SYMBOLS_ICONS) {
      if (name.startsWith(query)) {
        startsWith.push(name);
      } else if (name.includes(query)) {
        contains.push(name);
      }
    }

    return [...startsWith, ...contains];
  };

  const renderGrid = (icons) => {
    const visible = icons.slice(0, 96);
    grid.innerHTML = visible.map((name) => {
      return `
        <button
          type="button"
          class="material-icon-card${state.icon === name ? " is-selected" : ""}"
          data-icon-name="${name}"
          aria-pressed="${state.icon === name ? "true" : "false"}"
        >
          ${createSymbol(name, state)}
          <span class="material-icon-card__name">${name}</span>
        </button>
      `;
    }).join("");

    if (!visible.length) {
      grid.innerHTML = `
        <div class="material-icon-empty">
          <strong>No icon match</strong>
          <span>Try a snake_case Material Symbols name.</span>
        </div>
      `;
    }

    count.textContent = `${icons.length.toLocaleString()} matches`;
  };

  const render = () => {
    preview.innerHTML = createSymbol(state.icon, state, null);
    renderGrid(filteredIcons());
  };

  form?.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.dataset.iconAxis) {
      return;
    }

    state[target.dataset.iconAxis] = target.value;
    render();
  });

  search?.addEventListener("input", (event) => {
    state.query = event.target.value;
    render();
  });

  grid?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-icon-name]");
    if (!(button instanceof HTMLButtonElement)) {
      return;
    }

    pickIcon(button.dataset.iconName, { scroll: true });
  });

  render();
}

function mountBundledIcons(root) {
  if (root.dataset.bundledIconsMounted === "true") {
    return;
  }
  root.dataset.bundledIconsMounted = "true";

  const defaultState = { fill: "0", weight: "300", size: "24" };

  const html = Object.entries(NANAOS_ICON_CATEGORIES).map(([category, icons]) => `
    <div class="bundled-icon-group">
      <h3 class="bundled-icon-group__label">${category}</h3>
      <div class="icon-sample-grid">
        ${icons.map((name) => `
          <button
            type="button"
            class="icon-swatch icon-swatch--pick"
            data-bundled-icon-pick="${name}"
            aria-label="View ${name} in browser"
          >
            ${createSymbol(name, defaultState)}
            <code>${name}</code>
          </button>
        `).join("")}
      </div>
    </div>
  `).join("");

  root.innerHTML = html;

  root.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-bundled-icon-pick]");
    if (!(btn instanceof HTMLButtonElement)) return;
    globalPickIcon?.(btn.dataset.bundledIconPick, { scroll: true });
  });
}

export function mountCatalogPage(root = document) {
  root.querySelectorAll("[data-icon-browser]").forEach(mountMaterialBrowser);
  root.querySelectorAll("[data-bundled-icons]").forEach(mountBundledIcons);
}

ready(() => mountCatalogPage(document));

document.addEventListener("catalog:page-ready", (event) => {
  mountCatalogPage(event.detail?.root || document);
});
