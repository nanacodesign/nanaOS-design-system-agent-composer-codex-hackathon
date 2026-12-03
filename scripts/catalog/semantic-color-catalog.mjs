import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import * as sass from "sass";

const COLOR_ROOT = "src/foundations";
const BRAND_BOUNDARY_SELECTOR = /^(?::root|\[data-appearance\]|\[data-appearance="?(?:neutral|brand)"?\]|\[data-brand-color\]|\[data-brand-color(?:~=|=)"?(?:brand|system)"?\])$/;
const isRootDefaultSelector = (selector) => [
  ":root",
  ':root:not([data-appearance=brand],[data-brand-color~=brand])',
].includes(selector.replace(/["'\s]/g, ""));
// Brand mappings belong exclusively to the Brand catalog page.
const GROUPS = ["core", "system", "syntax", "chart"];
const GROUP_LABELS = {
  core: "Foreground, background, and border tokens",
  system: "Action, status, diff, writing, and interaction color tokens",
  syntax: "Code syntax highlighting tokens",
  chart: "Chart series color tokens",
};

async function scssFiles(repoRoot, directory) {
  const entries = await readdir(path.join(repoRoot, directory), { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const file = `${directory}/${entry.name}`;
    if (entry.isDirectory()) return scssFiles(repoRoot, file);
    return entry.name.endsWith(".scss") ? [file] : [];
  }));
  return files.flat().sort();
}

// Parse compiler output, not authored SCSS: commented examples, mixin bodies,
// Sass interpolation, and planned tokens must never become catalog rows.
export function rootDeclarations(css, { rejectDuplicates = false } = {}) {
  const declarations = new Map();
  const uncommented = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // A rule counts when `:root` is one of its selectors, e.g. the defaults
  // declared on `:root, [data-brand-color="system"]`. Scoped-only rules are
  // brand application policies, not source semantic declarations.
  for (const rule of uncommented.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    if (!splitArguments(rule[1]).some(isRootDefaultSelector)) continue;
    for (const match of rule[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      if (rejectDuplicates && declarations.has(match[1])) {
        throw new Error(`Duplicate semantic declaration ${match[1]}`);
      }
      declarations.set(match[1], match[2].trim().replace(/\s+/g, " "));
    }
  }
  return declarations;
}

function splitArguments(value) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i += 1) {
    if (value[i] === "(") depth += 1;
    if (value[i] === ")") depth -= 1;
    if (value[i] === "," && depth === 0) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts;
}

function replaceFunctions(value, name, replace) {
  const pattern = new RegExp(`\\b${name}\\(`, "g");
  let result = "";
  let end = 0;
  for (let match; (match = pattern.exec(value));) {
    let cursor = pattern.lastIndex;
    let depth = 1;
    for (; cursor < value.length && depth > 0; cursor += 1) {
      if (value[cursor] === "(") depth += 1;
      if (value[cursor] === ")") depth -= 1;
    }
    if (depth !== 0) throw new Error(`Unbalanced ${name}() in ${value}`);
    result += value.slice(end, match.index) + replace(value.slice(pattern.lastIndex, cursor - 1));
    end = cursor;
    pattern.lastIndex = cursor;
  }
  return result + value.slice(end);
}

// mode "reference" keeps the declaration's own reference for the theme: the
// token a reader names, such as the Background rung a state plane paints.
// "primitive" follows Semantic aliases to the Primitive they end
// on, and "value" resolves every reference to a literal color.
function resolveExpression(value, theme, definitions, semanticNames, mode, stack) {
  const themed = replaceFunctions(value, "light-dark", (contents) => {
    const choices = splitArguments(contents);
    if (choices.length !== 2) throw new Error(`Invalid light-dark(${contents})`);
    return resolveExpression(choices[theme === "light" ? 0 : 1], theme,
      definitions, semanticNames, mode, stack);
  });
  return replaceFunctions(themed, "var", (contents) => {
    const [name, ...fallback] = splitArguments(contents);
    if (!definitions.has(name)) {
      if (fallback.length) {
        return resolveExpression(fallback.join(", "), theme, definitions,
          semanticNames, mode, stack);
      }
      throw new Error(`Unresolved color reference ${name} in ${stack.join(" -> ")}`);
    }
    if (stack.includes(name)) throw new Error(`Circular color reference: ${[...stack, name].join(" -> ")}`);
    const resolved = resolveExpression(definitions.get(name), theme, definitions,
      semanticNames, mode, [...stack, name]);
    if (mode === "value" || (mode === "primitive" && semanticNames.has(name))) return resolved;
    return `var(${name})`;
  });
}

function validateDependencyGraph(names, definitions) {
  const visited = new Set();
  const visit = (name, stack = []) => {
    if (stack.includes(name)) throw new Error(`Circular color reference: ${[...stack, name].join(" -> ")}`);
    if (visited.has(name) || !definitions.has(name)) return;
    for (const match of definitions.get(name).matchAll(/\bvar\(\s*(--[\w-]+)/g)) {
      visit(match[1], [...stack, name]);
    }
    visited.add(name);
  };
  for (const name of names) visit(name);
}

export function verifySemanticColorRuntime(rows, css) {
  const definitions = rootDeclarations(css);
  const semanticNames = new Set(rows.map((row) => row.name));
  const failures = [];
  try {
    validateDependencyGraph(semanticNames, definitions);
  } catch (error) {
    failures.push(error.message);
  }
  const normalize = (value) => value.replace(/\s*([(),])\s*/g, "$1").trim();
  for (const name of definitions.keys()) {
    const colorFamily = /^--(?:foreground|syntax|background|action|status|diff|writing|chart|state)(?:-|$)/.test(name)
      || /^--border(?:$|-(?!width-|radius-))/.test(name)
      || /^--brand-/.test(name)
      || /^--focus-ring(?:-.*)?-color$/.test(name);
    if (colorFamily && !semanticNames.has(name)) failures.push(`${name} remains in CSS but has no semantic source declaration`);
  }
  for (const row of rows) {
    if (!definitions.has(row.name)) {
      failures.push(`${row.name} is missing from the catalog CSS bundle`);
      continue;
    }
    if (normalize(definitions.get(row.name)) !== normalize(row.expression)) {
      failures.push(`${row.name}: CSS mapping ${definitions.get(row.name)}; source mapping ${row.expression}`);
    }
    for (const theme of ["light", "dark"]) {
      try {
        const value = resolveExpression(definitions.get(row.name), theme,
          definitions, semanticNames, "value", [row.name]);
        if (value !== row[theme].value) {
          failures.push(`${row.name} (${theme}): CSS ${value}; source ${row[theme].value}`);
        }
      } catch (error) {
        failures.push(`${row.name} (${theme}): ${error.message}`);
      }
    }
  }
  return failures;
}

// Brand semantics reuse exact System names plus a brandCode suffix,
// so ownership comes from the source file, not the token prefix.
const BRAND_SOURCE = `${COLOR_ROOT}/semantics/color/_brand.scss`;

function groupFor(name, source) {
  if (source === BRAND_SOURCE || name.startsWith("--brand-")) return "brand";
  if (name.startsWith("--syntax-")) return "syntax";
  if (name.startsWith("--chart-")) return "chart";
  if (/^--(?:foreground|background|border)(?:-|$)/.test(name)) return "core";
  return "system";
}

export async function loadSemanticColorCatalog(repoRoot) {
  const primitives = [
    ...await scssFiles(repoRoot, `${COLOR_ROOT}/primitives/color`),
    ...await scssFiles(repoRoot, `${COLOR_ROOT}/primitives/opacity`),
  ];
  const colors = await scssFiles(repoRoot, `${COLOR_ROOT}/semantics/color`);
  const interactions = await scssFiles(repoRoot, `${COLOR_ROOT}/semantics/interaction`);
  const definitions = new Map();
  const semantic = new Map();
  for (const file of [...primitives, ...colors, ...interactions]) {
    const compiled = sass.compile(path.join(repoRoot, file), { style: "expanded" });
    if (colors.includes(file) || interactions.includes(file)) {
      const otherRules = compiled.css.replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/([^{}]*)\{[^{}]*\}/g, (rule, selectors) =>
          (splitArguments(selectors).every((selector) => BRAND_BOUNDARY_SELECTOR.test(selector.trim()) || isRootDefaultSelector(selector)) ? "" : rule))
        .trim();
      if (otherRules) {
        throw new Error(`${file}: semantic colors must use :root declarations and light-dark(), not conditional or scoped overrides`);
      }
    }
    const declarations = rootDeclarations(compiled.css, { rejectDuplicates: colors.includes(file) || interactions.includes(file) });
    for (const [name, expression] of declarations) {
      definitions.set(name, expression);
      const isColor = colors.includes(file)
        || (interactions.includes(file) && (/^--state-/.test(name) || /^--focus-ring(?:-.*)?-color$/.test(name)));
      if (!isColor) continue;
      if (semantic.has(name)) throw new Error(`Duplicate semantic color ${name}: ${semantic.get(name).source}, ${file}`);
      semantic.set(name, { name, expression, source: file });
    }
  }
  const semanticNames = new Set(semantic.keys());
  if (!semanticNames.size) throw new Error("No semantic color declarations found");
  validateDependencyGraph(semanticNames, definitions);
  return [...semantic.values()].map((row) => ({
    ...row,
    group: groupFor(row.name, row.source),
    property: /(?:^--(?:brand-)?border(?:-|$)|-border$|^--focus-ring)/.test(row.name) ? "border-color" : "background-color",
    ...Object.fromEntries(["light", "dark"].map((theme) => [theme, {
      reference: resolveExpression(row.expression, theme, definitions, semanticNames, "reference", [row.name]),
      mapping: resolveExpression(row.expression, theme, definitions, semanticNames, "primitive", [row.name]),
      value: resolveExpression(row.expression, theme, definitions, semanticNames, "value", [row.name]),
    }])),
  }));
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g,
  (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

// The cell shows what the token's declaration names. A Semantic reference
// (a state plane naming its Background rung) links to that token's
// row on this page and carries the Primitive it ends on as its title; a
// system Primitive reference links to the Primitive catalog.
function renderCell(row, theme, brandPrimitives, semanticNames) {
  const swatchClass = row.property === "border-color" ? " color-border-swatch" : "";
  // A chart fill's swatch is the bar Chart draws: the fill inside a 1px
  // border-a10 hairline.
  const chartFill = /^--chart-categorical-[a-z]+-fill$/.test(row.name);
  const swatchStyle = chartFill
    ? `background-color: var(${row.name}); box-shadow: inset 0 0 0 var(--border-width-1) var(--border-a10);`
    : `${row.property}: var(${row.name});`;
  const { reference, mapping } = row[theme];
  const rendered = escapeHtml(reference).replace(/var\((--[\w-]+)\)/g, (_reference, name) => {
    if (name.startsWith("--opacity-")) return name;
    const id = `semantic-${row.name.slice(2)}-${theme}-${name.slice(2)}`;
    if (semanticNames.has(name)) {
      return `<a id="${id}" class="color-semantic-table__semantic" href="#token-${name.slice(2)}" title="${escapeHtml(mapping)}">${name}</a>`;
    }
    // A Brand primitive has no catalog page: it shows as its name.
    if (brandPrimitives.has(name)) return name;
    return `<a id="${id}" class="color-semantic-table__primitive" href="/foundations/color-primitives.html#${name.slice(2)}">${name}</a>`;
  });
  return `<td data-color-theme="${theme}"><span class="doc-tokens__swatch${swatchClass}" data-color-token="${row.name}" aria-hidden="true" style="${swatchStyle}"></span><code class="catalog-table__value">${rendered}</code></td>`;
}

function renderTable(rows, group, brandPrimitives) {
  const semanticNames = new Set(rows.map((row) => row.name));
  const body = rows.filter((row) => row.group === group).map((row) =>
    `<tr id="token-${row.name.slice(2)}" data-semantic-token="${row.name}"><th scope="row"><code>${row.name}</code></th>${renderCell(row, "light", brandPrimitives, semanticNames)}${renderCell(row, "dark", brandPrimitives, semanticNames)}</tr>`).join("\n");
  return `<n-table class="content-layout__breakout" data-lane="1200">
  <table class="data-table color-semantic-table color-semantic-table--${group}" aria-label="${GROUP_LABELS[group]}">
    <thead><tr><th scope="col">Semantic token</th><th scope="col" data-color-theme="light">Light</th><th scope="col" data-color-theme="dark">Dark</th></tr></thead>
    <tbody>${body}</tbody>
  </table>
</n-table>`;
}

export async function renderSemanticColorCatalog(sectionsHtml, { repoRoot }) {
  const rows = await loadSemanticColorCatalog(repoRoot);
  const brandSource = await readFile(path.join(repoRoot, COLOR_ROOT, "primitives/color/_brand.scss"), "utf8")
    .catch((error) => { if (error.code === "ENOENT") return ""; throw error; });
  const brandPrimitives = rootDeclarations(brandSource);
  for (const group of GROUPS) {
    const marker = `<!-- semantic-color-catalog:${group} -->`;
    if (sectionsHtml.split(marker).length !== 2) {
      throw new Error(`Semantic color catalog requires exactly one ${marker}`);
    }
    sectionsHtml = sectionsHtml.replace(marker, () => renderTable(rows, group, brandPrimitives));
  }
  if (/semantic-color-catalog:/.test(sectionsHtml)) throw new Error("Unknown semantic color catalog marker");
  return sectionsHtml;
}
