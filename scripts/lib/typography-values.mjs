import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as sass from 'sass';

export const TYPOGRAPHY_SOURCES = [
  'src/foundations/primitives/typography/_typography.scss',
  'src/foundations/semantics/typography/_default.scss',
];
export const TYPOGRAPHY_PROPERTIES = ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing'];

// A theme pair joins both branches in one declaration (scheme-pair() in
// src/foundations/base/_mixins.scss): the light branch, then the dark branch.
const SCHEME_PAIR = /^var\(\s*--nanaos-internal-scheme-light\s*,\s*([\s\S]+?)\)\s+var\(\s*--nanaos-internal-scheme-dark\s*,\s*([\s\S]+)\)$/;
export function splitSchemePair(value) {
  const match = value.trim().match(SCHEME_PAIR);
  if (!match) return null;
  const balanced = (text) => (text.match(/\(/g) || []).length === (text.match(/\)/g) || []).length;
  // The light branch ends at the first close that balances it, so a nested var() stays whole.
  let light = match[1];
  let dark = match[2];
  while (!balanced(light) && dark.startsWith(')')) { light += ')'; dark = dark.slice(1).replace(/^\s+var\(\s*--nanaos-internal-scheme-dark\s*,\s*/, ''); }
  if (!balanced(light) || !balanced(dark)) return null;
  return { light: light.trim(), dark: dark.trim() };
}

// Read the compiler's flat utility rules, never parse Sass argument positions
// or infer a dark weight from its light weight. The mixins own both themes,
// in one declaration per axis.
export function typographyDeclarations(css) {
  const styles = new Map();
  const primitives = new Map();
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, body] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = Object.fromEntries(body.split(';').filter(part => part.includes(':')).map(part => {
      const colon = part.indexOf(':');
      return [part.slice(0, colon).trim(), part.slice(colon + 1).trim()];
    }));
    if (selector.trim() === ':root') {
      for (const [key, value] of Object.entries(declarations)) if (key.startsWith('--')) primitives.set(key, value);
    }
    const className = selector.trim().match(/^\.(typography-[a-z]+-[\w-]+)$/)?.[1];
    if (!className) continue;
    const entry = styles.get(className) || { light: {}, dark: {} };
    for (const [key, value] of Object.entries(declarations)) {
      const pair = splitSchemePair(value);
      if (pair) { entry.light[key] = pair.light; if (pair.dark !== pair.light) entry.dark[key] = pair.dark; }
      else entry.light[key] = value;
    }
    styles.set(className, entry);
  }
  return { styles, primitives };
}

function resolveValue(value, primitives, stack = []) {
  return value.replace(/var\(\s*(--[\w-]+)\s*\)/g, (_, name) => {
    if (stack.includes(name)) throw new Error(`Circular typography token: ${[...stack, name].join(' -> ')}`);
    if (!primitives.has(name)) throw new Error(`Unresolved typography token: ${name}`);
    return resolveValue(primitives.get(name), primitives, [...stack, name]);
  });
}

export function resolveTypography(properties, primitives) {
  return Object.fromEntries(TYPOGRAPHY_PROPERTIES.map(property => {
    if (!properties[property]) throw new Error(`Typography is missing ${property}`);
    const resolved = resolveValue(properties[property], primitives);
    if (resolved.includes('var(')) throw new Error(`Unsupported typography expression: ${resolved}`);
    return [property, resolved];
  }));
}

export function loadTypographyModel(repoRoot) {
  const { css } = sass.compileString(`
    @use "./src/foundations/primitives/typography/typography";
    @use "./src/foundations/semantics/typography/default" as semantic;
    @include semantic.utilities;
  `, { url: pathToFileURL(path.join(repoRoot, '__typography-probe.scss')), style: 'expanded' });
  const { styles, primitives } = typographyDeclarations(css);
  if (!styles.size) throw new Error('The semantic typography utility map is empty');
  const rows = [...styles].map(([className, values]) => {
    const [, role, variant] = className.match(/^typography-([a-z]+)-(.+)$/);
    const light = values.light;
    const dark = { ...light, ...values.dark };
    const resolved = { light: resolveTypography(light, primitives), dark: resolveTypography(dark, primitives) };
    for (const theme of ['light', 'dark']) {
      if (!(Number(resolved[theme]['font-weight']) > 0)) throw new Error(`${className}: invalid ${theme} weight`);
    }
    return { className, role, variant, light, dark, resolved };
  });
  const scaleProperties = ['min', 'max', 'container-min', 'container-max', 'preferred'];
  const references = Object.fromEntries(scaleProperties.map(property => [property, `var(--typography-display-fluid-${property})`]));
  const scales = {
    'fluid-28-64': {
      role: 'display', containerAttribute: 'data-type-container="display"', containerName: 'nanaos-type',
      references, resolved: Object.fromEntries(Object.entries(references).map(([name, value]) => [name, resolveValue(value, primitives)])),
      containerBasis: 'Nearest eligible inline-size ancestor; no intervening size containers.',
      fallback: 'The selected fixed utility size when the named container or feature support is missing.',
    },
  };
  return { _generated: 'Generated from typography SCSS. Do not edit.', sources: TYPOGRAPHY_SOURCES, primitives: Object.fromEntries(primitives), scales, rows };
}

// Check the actual emitted values and primitive resolution, not just whether
// a class name exists. This also works for minified and package layer CSS.
export function verifyTypographyCss(model, css, label = 'CSS') {
  const { styles, primitives } = typographyDeclarations(css);
  const failures = [];
  const normalized = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '').replace(/["']/g, '');
  const scaleSelector = ':is(.typography-display-48,.typography-display-56,.typography-display-64)[data-type-scale=fluid-28-64]';
  const guardedScale = '@supports(container-type:inline-size)and(font-size:1cqi){@containernanaos-type(inline-size>=0){' + scaleSelector + '{font-size:clamp(var(--typography-display-fluid-min),var(--typography-display-fluid-preferred),var(--typography-display-fluid-max))';
  if (!normalized.includes(guardedScale)) failures.push(`${label}: missing or changed guarded Display scale`);
  if (!normalized.includes('[data-type-container=display]{container:nanaos-type/inline-size')) failures.push(`${label}: missing Display container opt-in`);
  for (const [name, value] of Object.entries(model.primitives)) {
    if (primitives.get(name) !== value) failures.push(`${label}: typography token ${name} is stale or missing`);
  }
  for (const row of model.rows) {
    const actual = styles.get(row.className);
    if (!actual) { failures.push(`${label}: missing ${row.className}`); continue; }
    for (const theme of ['light', 'dark']) {
      const properties = { ...actual.light, ...(theme === 'dark' ? actual.dark : {}) };
      try {
        const resolved = resolveTypography(properties, primitives);
        for (const property of TYPOGRAPHY_PROPERTIES) {
          if (properties[property] !== row[theme][property] || resolved[property] !== row.resolved[theme][property]) {
            failures.push(`${label}: ${row.className} ${theme} ${property}: ${properties[property]} (${resolved[property]}) != ${row[theme][property]} (${row.resolved[theme][property]})`);
          }
        }
      } catch (error) { failures.push(`${label}: ${row.className} ${theme}: ${error.message}`); }
    }
  }
  for (const name of styles.keys()) if (!model.rows.some(row => row.className === name)) failures.push(`${label}: undeclared ${name}`);
  return failures;
}

export function typographyContracts(model) {
  const extensions = { ...(model.profiles ? { profiles: model.profiles } : {}), scales: model.scales };
  const source = { $extensions: extensions };
  const tokens = { $extensions: extensions };
  const names = { 'font-family': 'fontFamily', 'font-size': 'fontSize', 'font-weight': 'fontWeight', 'line-height': 'lineHeight', 'letter-spacing': 'letterSpacing' };
  for (const row of model.rows) {
    source[row.role] ??= {};
    tokens[row.role] ??= {};
    source[row.role][row.variant] = { className: row.className, light: row.light, dark: row.dark };
    tokens[row.role][row.variant] = {};
    for (const theme of ['light', 'dark']) {
      const value = Object.fromEntries(TYPOGRAPHY_PROPERTIES.map(property => {
        let reference = row[theme][property];
        const seen = new Set();
        while (/^var\(--typography-/.test(reference)) {
          const name = reference.match(/^var\((--[\w-]+)\)$/)?.[1];
          if (!name || seen.has(name) || !model.primitives[name]) throw new Error(`${row.className}: invalid semantic typography reference ${reference}`);
          seen.add(name);
          reference = model.primitives[name];
        }
        const match = reference.match(/^var\(--(font-family|font-size|font-weight|line-height|letter-spacing)-([\w-]+)\)$/);
        if (!match) throw new Error(`${row.className} ${property} must reference a typography primitive`);
        return [names[property], `{typography.primitive.${match[1]}.${match[2]}}`];
      }));
      tokens[row.role][row.variant][theme] = { $type: 'typography', $value: value, $extensions: { className: row.className } };
    }
  }
  return { source, tokens };
}
