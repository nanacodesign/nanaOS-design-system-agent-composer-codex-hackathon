#!/usr/bin/env node
// npm run audit:a11y
// Reads authored and generated source and checks eight WCAG 2.2 success
// criteria (1.1.1, 1.4.1, 2.1.1, 2.2.2, 2.4.7, 2.5.8, 3.3.2, 4.1.2) plus the
// APCA text rungs (runtime text uses foreground-default to dim3). A finding names the criterion, the
// file and the line. An intentional exception carries an adjacent
// a11y-contrast:, a11y-focus: or a11y-motion: comment saying why.

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "sass";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const fromRoot = (...segments) => path.join(root, ...segments);
const relative = (file) => path.relative(root, file).split(path.sep).join("/");

const findings = [];

function report(criterion, file, line, message) {
  findings.push({ criterion, file: relative(file), line, message });
}

function lineNumberAt(source, index) {
  return source.slice(0, index).split("\n").length;
}

async function walk(directory, predicate) {
  const files = [];
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error?.code === "ENOENT") return files;
    throw error;
  }
  for (const entry of entries) {
    if (["node_modules", ".next", "dist", "coverage"].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(target, predicate));
    else if (predicate(target)) files.push(target);
  }
  return files;
}

function nearbyAnnotation(lines, index, annotation) {
  return lines.slice(Math.max(0, index - 3), index + 1).some((line) => line.includes(annotation));
}

function attributeValue(attributes, name) {
  const match = attributes.match(
    new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{([^}]*)\\})`, "i"),
  );
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

function hasAttribute(attributes, name) {
  return new RegExp(`(?:^|\\s)${name}(?:\\s*=|\\s|$)`, "i").test(attributes);
}

function removeAriaHiddenContent(markup) {
  let output = markup;
  const hiddenPair = /<([a-z][\w-]*)\b[^>]*\baria-hidden\s*=\s*["']true["'][^>]*>[\s\S]*?<\/\1>/gi;
  while (hiddenPair.test(output)) output = output.replace(hiddenPair, "");
  return output.replace(/<[^>]*\baria-hidden\s*=\s*["']true["'][^>]*\/?\s*>/gi, "");
}

function maskIgnoredHtml(source) {
  const mask = (value) => value.replace(/[^\n]/g, " ");
  return source
    .replace(/<!--[\s\S]*?-->/g, mask)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, mask)
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, mask);
}

// Recipes, pattern runtimes, and catalog scripts author markup inside string
// and Lit templates. Unescape quoted strings and drop Lit binding prefixes
// (`?hidden=`, `.value=`, `@click=`) so the HTML checks read them as markup.
// Block comments are masked; newlines are kept so line numbers stay true.
function normalizeScriptMarkup(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (value) => value.replace(/[^\n]/g, " "))
    .replace(/\\"/g, '"')
    .replace(/(\s)[?.@]([a-zA-Z-]+)=/g, "$1$2=")
    // A simple binding becomes a quoted value, so `for=${id}` finds `id=${id}`.
    .replace(/=\$\{([^{}"'`]*)\}/g, '="${$1}"')
    // Arrows and comparisons inside a tag's bindings are not the tag's end.
    .replace(/=>/g, "=\u203a")
    .replace(/ >(=?) /g, " \u203a$1 ");
}

const SCRIPT_MARKUP = /\.(tsx|ts|mjs|js)$/;
function isMarkupFile(file) {
  if (file.endsWith(".html")) return true;
  return SCRIPT_MARKUP.test(file) && !/\.(d\.ts|min\.js|test\.m?js)$/.test(file);
}

async function auditRules() {
  const [focus, target, reducedRule] = await Promise.all([
    fs.readFile(fromRoot("src/rules/_focus-visible.rules.scss"), "utf8"),
    fs.readFile(fromRoot("src/rules/_target-size.rules.scss"), "utf8"),
    fs.readFile(fromRoot("src/rules/_reduced-motion.rules.scss"), "utf8"),
  ]);

  if (!focus.includes("&:focus-visible") || !focus.includes("--focus-ring-color")) {
    report("SC 2.4.7", fromRoot("src/rules/_focus-visible.rules.scss"), 1, "The shared keyboard focus ring rule is missing.");
  }
  if (!target.includes("var(--target-size-32)") || !target.includes("min-width") || !target.includes("min-height")) {
    report("SC 2.5.8", fromRoot("src/rules/_target-size.rules.scss"), 1, "The shared 32×32 target-size floor is missing.");
  }
  // Compile the authored entry so generated imports and mixin includes are
  // checked at their actual selectors/media bindings, not as unused text.
  const reducedCss = compile(fromRoot("src/foundations/semantics/accessibility/_reduced-motion.scss"), { style: "expanded" }).css;
  const reducedPolicy = collectReducedMotionOverrides(reducedCss);
  if (!reducedRule.includes("prefers-reduced-motion: reduce") || reducedPolicy.tokens.size === 0) {
    report("SC 2.2.2", fromRoot("src/rules/_reduced-motion.rules.scss"), 1, "Reduced-motion rule and semantic overrides must both remain present.");
  }
  if (!reducedPolicy.stopsAnimations) {
    report("SC 2.2.2", fromRoot("src/foundations/semantics/accessibility/_reduced-motion.scss"), 1, "OS reduced motion must stop continuous animations on elements and pseudo-elements.");
  }

  return reducedPolicy.tokens;
}

/** Inspect expanded compiled CSS, accepting only unconditional OS-reduce rules. */
export function collectReducedMotionOverrides(css) {
  const tokens = new Set();
  const stoppedSelectors = new Set();
  const stack = [];
  const reducedMedia = /^@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)$/i;
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, text, bracket] of source.matchAll(/([^{}]*)([{}])/g)) {
    if (bracket === "{") {
      stack.push(text.trim());
      continue;
    }
    const selector = stack.pop();
    if (!selector || selector.startsWith("@")) continue;
    const rules = stack.filter((header) => header.startsWith("@"));
    if (!rules.some((header) => reducedMedia.test(header))) continue;
    // A print/width/supports gate cannot establish the global accessibility rule.
    if (rules.some((header) => !reducedMedia.test(header) && !/^@layer\b/.test(header))) continue;
    const selectors = selector.split(",").map((value) => value.trim());
    if (selectors.some((value) => [":root", "html", "*"].includes(value))) {
      // The reserved zero primitive is the bound form of the override.
      for (const [, token] of text.matchAll(/--([a-z0-9-]+)\s*:\s*(?:0(?:ms|s)|var\(--duration-0\))\s+linear(?:\s*!important)?\s*;/g)) tokens.add(token);
    }
    if (/(?:^|;)\s*animation(?:-name)?\s*:\s*none(?:\s*!important)?\s*;/.test(text)) {
      selectors.forEach((value) => stoppedSelectors.add(value));
    }
  }
  return { tokens, stopsAnimations: ["*", "*::before", "*::after"].every((selector) => stoppedSelectors.has(selector)) };
}

async function auditStyles(reducedTokens) {
  const styleRoots = [
    "src/components",
    "src/patterns",
    "src/capabilities",
    "src/foundations/semantics/typography/text-composition",
    "catalog/assets/css",
    "apps/portal/app",
  ];
  const styleFiles = (await Promise.all(styleRoots.map((directory) =>
    walk(fromRoot(directory), (file) => file.endsWith(".scss") || file.endsWith(".css"))
  ))).flat().filter((file) => !file.endsWith("catalog/assets/css/catalog.css"));

  for (const file of styleFiles) {
    const source = await fs.readFile(file, "utf8");
    const lines = source.split("\n");
    lines.forEach((line, index) => {
      // APCA use-case tiers: default/dim1/dim2/dim3 are text rungs; dim4 is
      // disabled spot text and dim5..8 are non-text, so each needs a rationale.
      if (/var\(--foreground-dim[4-8]\)/.test(line) && !nearbyAnnotation(lines, index, "a11y-contrast:")) {
        report(
          "APCA text tiers",
          file,
          index + 1,
          "Runtime text uses foreground-default/dim1/dim2/dim3 (body copy: default/dim1, or dim2 in a reading lane on background-default and dim1); dim4+ requires an explicit disabled, spot, or decorative rationale.",
        );
      }
      if (/\boutline\s*:\s*(?:none|0)\b/.test(line) && !nearbyAnnotation(lines, index, "a11y-focus:")) {
        report(
          "SC 2.4.7",
          file,
          index + 1,
          "Outline suppression has no adjacent pointer-only or delegated focus-indicator rationale.",
        );
      }
    });

    for (const match of source.matchAll(/\banimation(?:-name)?\s*:\s*([^;]+);/g)) {
      const declaration = match[1].trim();
      if (/^none(?:\s*!important)?$/.test(declaration)) continue;
      const tokens = [...declaration.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((token) => token[1]);
      if (tokens.length === 0) {
        if (nearbyAnnotation(lines, lineNumberAt(source, match.index) - 1, "a11y-motion:")) continue;
        report("SC 2.2.2", file, lineNumberAt(source, match.index), "Animation must use a semantic motion token with a reduced-motion override.");
        continue;
      }
      for (const token of tokens) {
        if (!reducedTokens.has(token)) {
          report("SC 2.2.2", file, lineNumberAt(source, match.index), `Motion token --${token} has no 0ms reduced-motion override.`);
        }
      }
    }
  }

  const [calendar, toc] = await Promise.all([
    fs.readFile(fromRoot("src/components/calendar/_calendar.scss"), "utf8"),
    fs.readFile(fromRoot("src/components/table-of-contents/_table-of-contents.scss"), "utf8"),
  ]);
  if (!/data-marker-status="warning"[\s\S]*?transform:\s*rotate\(45deg\)/.test(calendar) ||
      !/data-marker-status="error"[\s\S]*?border-radius:\s*var\(--border-radius-0\)/.test(calendar)) {
    report("SC 1.4.1", fromRoot("src/components/calendar/_calendar.scss"), 1, "Calendar marker statuses must differ by shape as well as color.");
  }
  if (!/table-of-contents__link:is\(\.is-current, :target-current\)[\s\S]*?font-weight:\s*var\(--font-weight-600\)/.test(toc)) {
    report("SC 1.4.1", fromRoot("src/components/table-of-contents/_table-of-contents.scss"), 1, "The current section must expose a non-color visual indicator.");
  }
}

async function auditContracts() {
  const registryFiles = await walk(fromRoot("generated/registry"), (file) => file.endsWith(".json"));
  for (const file of registryFiles) {
    const component = JSON.parse(await fs.readFile(file, "utf8"));
    if (!Array.isArray(component.accessibility?.ariaRequirements) || component.accessibility.ariaRequirements.length === 0) {
      report("SC 4.1.2", file, 1, "Component contract is missing explicit ARIA requirements.");
    }
    const nativeControl = component.capabilities?.interaction?.nativeControl;
    if (nativeControl && !["none", "progressbar"].includes(nativeControl) && component.accessibility?.requiresFocusVisible !== true) {
      report("SC 2.4.7", file, 1, `Interactive contract (${nativeControl}) must require visible keyboard focus.`);
    }
  }
  return registryFiles.length;
}

async function auditMarkup() {
  const markupRoots = ["catalog", "src", "apps/portal/app"];
  const markupFiles = (await Promise.all(markupRoots.map((directory) =>
    walk(fromRoot(directory), isMarkupFile)
  ))).flat();

  for (const file of markupFiles) {
    const source = await fs.readFile(file, "utf8");
    const scannedSource = file.endsWith(".html") ? maskIgnoredHtml(source) : normalizeScriptMarkup(source);

    for (const match of scannedSource.matchAll(/<img\b([^>]*)>/g)) {
      // In a script, a bare `<img>` is prose naming the element, not markup.
      if (!file.endsWith(".html") && !match[1].trim()) continue;
      if (!hasAttribute(match[1], "alt")) {
        report("SC 1.1.1", file, lineNumberAt(scannedSource, match.index), "Image is missing an alt attribute.");
      }
    }

    for (const match of scannedSource.matchAll(/<(div|span)\b([^>]*)>/g)) {
      const attributes = match[2];
      if (attributeValue(attributes, "role") !== "button") continue;
      if (!hasAttribute(attributes, "tabindex") && !hasAttribute(attributes, "tabIndex")) {
        report("SC 2.1.1", file, lineNumberAt(scannedSource, match.index), "A role=button surrogate is missing keyboard focusability.");
      }
    }

    for (const match of scannedSource.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      const attributes = match[1];
      if (hasAttribute(attributes, "aria-label") || hasAttribute(attributes, "aria-labelledby") || hasAttribute(attributes, "title")) continue;
      const before = scannedSource.slice(0, match.index);
      if (before.lastIndexOf("<label") > before.lastIndexOf("</label>")) continue;
      const id = attributeValue(attributes, "id");
      if (id && new RegExp(`<label\\b[^>]*\\b(?:for|htmlFor)\\s*=\\s*["']${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`, "i").test(scannedSource)) continue;
      const visibleBody = removeAriaHiddenContent(match[2])
        .replace(/<[^>]+>/g, " ")
        .replace(/&(?:nbsp|#160);/gi, " ")
        .replace(/\{[^}]+\}/g, " ")
        .trim();
      if (!visibleBody) {
        report("SC 4.1.2", file, lineNumberAt(scannedSource, match.index), "Icon-only button is missing an accessible name.");
      }
    }

    for (const match of scannedSource.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
      const control = match[1].toLowerCase();
      const attributes = match[2];
      if (hasAttribute(attributes, "hidden") || (control === "input" && attributeValue(attributes, "type") === "hidden")) continue;
      if (hasAttribute(attributes, "aria-label") || hasAttribute(attributes, "aria-labelledby")) continue;
      const id = attributeValue(attributes, "id");
      if (id && new RegExp(`<label\\b[^>]*\\b(?:for|htmlFor)\\s*=\\s*["']${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`, "i").test(scannedSource)) continue;
      const before = scannedSource.slice(0, match.index);
      if (before.lastIndexOf("<label") > before.lastIndexOf("</label>")) continue;
      report("SC 3.3.2", file, lineNumberAt(scannedSource, match.index), "Native form control has no label, aria-label, or aria-labelledby association.");
    }
  }
  return markupFiles.length;
}

async function main() {
  const reducedTokens = await auditRules();
  const [componentCount, markupCount] = await Promise.all([
    auditContracts(),
    auditMarkup(),
    auditStyles(reducedTokens),
  ]);

  findings.sort((left, right) =>
    left.file.localeCompare(right.file) || left.line - right.line || left.criterion.localeCompare(right.criterion)
  );
  if (findings.length > 0) {
    console.error(`[a11y] FAIL: ${findings.length} WCAG or system accessibility finding(s).`);
    for (const finding of findings) {
      console.error(`- ${finding.criterion} | ${finding.file}:${finding.line}  ${finding.message}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(`[a11y] OK: ${componentCount} component contracts and ${markupCount} authored/generated markup files pass focus, labels, alternatives, motion, target-size, and legibility gates.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
