#!/usr/bin/env node
// nanaos-check-tokens [paths...] [--ignore <path>]...
// Flags product code that references nanaOS color primitives (--pink-56-na,
// --blue-54, --neutral-98, ...). A primitive never changes with the theme, so
// a product that paints with one shows the Light value in Dark. Products use
// semantic tokens; for "the brand color" that is --brand-color-primary.
//
// Primitives are read from the installed dist/nanaos.tokens.css: every
// custom property declared with a literal color. Semantics never hold literals
// (scripts/sync-color-primitives.mjs asserts it), so the split is exact.
// Foundations copies in the product are skipped and their primitives join the
// list: Brand Machine downloads (marked by their header) and files that inline
// nanaOS's own primitives (assembled artifacts).
// Exit 0 when clean, 1 on findings, 2 on usage errors.
import { readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TOKENS_CSS = fileURLToPath(new URL("../../dist/nanaos.tokens.css", import.meta.url));
const EXTENSIONS = new Set([".css", ".scss", ".sass", ".less", ".html", ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts", ".vue", ".svelte", ".astro"]);
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "out", "coverage"]);
const ALLOW_COMMENT = "nanaos-allow-primitive";
const BRAND_MACHINE_HEADER = "/* nanaOS Brand Machine";
const LITERAL_COLOR = /^(?:oklch|oklab|lch|lab|rgba?|hsla?|hwb|color)\(|^#[0-9a-f]{3,8}\b/i;
const DECLARATION = /(--[a-z][\w-]*)\s*:\s*([^;]+);/gi;
const REFERENCE = /var\(\s*(--[a-z][\w-]*)/gi;
// Usage only: var(--x), a declaration --x:, or the exact string "--x" / '--x'
// (setProperty, style objects). Prose such as <code>--neutral-24</code> is not usage.
const USAGE = /var\(\s*(--[a-z][\w-]*)|(?<![\w-])(--[a-z][\w-]*)\s*:|(["'])(--[a-z][\w-]*)\3/gi;

const usage = () => {
  console.log("Usage: nanaos-check-tokens [paths...] [--ignore <path>]...");
  console.log("Flags references to nanaOS color primitives outside the design system.");
  console.log(`Allow one line on purpose with a comment containing "${ALLOW_COMMENT}".`);
};

function parseArgs(argv) {
  const paths = [];
  const ignore = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") { usage(); process.exit(0); }
    if (arg === "--ignore") {
      if (!argv[index + 1]) { usage(); process.exit(2); }
      ignore.push(resolve(argv[++index]));
    } else if (arg.startsWith("-")) {
      console.error(`Unknown option: ${arg}`);
      usage();
      process.exit(2);
    } else {
      paths.push(resolve(arg));
    }
  }
  return { paths: paths.length ? paths : [process.cwd()], ignore };
}

// Primitive names, plus the semantics that point at each one (one alias hop
// further, so --pink-56-na suggests --brand-color-primary, not only --action-primary-na).
export function readPrimitives(sources) {
  const primitives = new Set();
  const referrers = new Map();
  const declarations = sources.flatMap((css) => [...css.matchAll(DECLARATION)].map(([, name, value]) => [name, value.trim()]));
  for (const [name, value] of declarations) if (LITERAL_COLOR.test(value)) primitives.add(name);
  const add = (target, name) => {
    if (!referrers.has(target)) referrers.set(target, new Set());
    referrers.get(target).add(name);
  };
  for (const [name, value] of declarations) {
    if (primitives.has(name)) continue;
    for (const [, target] of value.matchAll(REFERENCE)) add(target, name);
  }
  const suggestions = new Map();
  for (const primitive of primitives) {
    const direct = [...(referrers.get(primitive) ?? [])];
    const aliases = direct.flatMap((name) => [...(referrers.get(name) ?? [])]);
    const ranked = [...new Set([...aliases, ...direct])]
      .filter((name) => !primitives.has(name))
      .sort((a, b) => rank(a, primitive) - rank(b, primitive) || a.localeCompare(b));
    suggestions.set(primitive, ranked.slice(0, 3));
  }
  return { primitives, suggestions };
}

// Brand primitives carry a brandCode suffix (--pink-56-na); their brand-color-*
// bindings come first. A System primitive points at System roles before bindings.
const BRAND_PRIMITIVE = /-\d+(?:-c\d+)?(?:-a\d+)?-[a-z][a-z0-9]*$/;
const rank = (name, primitive) => {
  const binding = name.startsWith("--brand-color-");
  if (!BRAND_PRIMITIVE.test(primitive)) return binding ? 1 : 0;
  return name === "--brand-color-primary" ? 0 : binding ? 1 : 2;
};

// A foundations copy: a Brand Machine download, or a file that declares one
// of nanaOS's own primitives with a literal color (inlined nanaOS CSS).
export function isFoundationsCopy(text, primitives) {
  if (text.includes(BRAND_MACHINE_HEADER)) return true;
  for (const [, name, value] of text.matchAll(DECLARATION)) {
    if (primitives.has(name) && LITERAL_COLOR.test(value.trim())) return true;
  }
  return false;
}

function* walk(path, ignore) {
  if (ignore.some((prefix) => path === prefix || path.startsWith(prefix + "/"))) return;
  const stat = statSync(path, { throwIfNoEntry: false });
  if (!stat) return;
  if (stat.isDirectory()) {
    for (const entry of readdirSync(path).sort()) {
      if (entry.startsWith(".") || SKIP_DIRS.has(entry)) continue;
      yield* walk(join(path, entry), ignore);
    }
  } else if (EXTENSIONS.has(extname(path)) && !/\.min\./.test(path)) {
    yield path;
  }
}

export function checkSource(text, { primitives, suggestions }) {
  const findings = [];
  text.split("\n").forEach((line, index) => {
    if (line.includes(ALLOW_COMMENT)) return;
    for (const match of line.matchAll(USAGE)) {
      const token = match[1] ?? match[2] ?? match[4];
      if (!primitives.has(token)) continue;
      findings.push({ line: index + 1, column: match.index + match[0].indexOf(token) + 1, token, suggest: suggestions.get(token) ?? [] });
    }
  });
  return findings;
}

function main() {
  const { paths, ignore } = parseArgs(process.argv.slice(2));
  let css;
  try {
    css = readFileSync(TOKENS_CSS, "utf8");
  } catch {
    console.error(`nanaos-check-tokens: cannot read ${TOKENS_CSS}. Build or reinstall nanaos.`);
    process.exit(2);
  }
  const nanaos = readPrimitives([css]);
  const files = paths.flatMap((root) => [...walk(root, ignore)]).map((file) => ({ file, text: readFileSync(file, "utf8") }));
  const copies = files.filter(({ text }) => isFoundationsCopy(text, nanaos.primitives));
  const index = readPrimitives([css, ...copies.filter(({ text }) => text.includes(BRAND_MACHINE_HEADER)).map(({ text }) => text)]);
  let count = 0;
  for (const { file, text } of files) {
    if (copies.some((copy) => copy.file === file)) continue;
    for (const finding of checkSource(text, index)) {
      count += 1;
      const hint = finding.suggest.length ? ` Use a semantic token, e.g. ${finding.suggest.join(", ")}.` : " Use a semantic token.";
      console.log(`${relative(process.cwd(), file)}:${finding.line}:${finding.column}  ${finding.token} is a color primitive.${hint}`);
    }
  }
  if (count) {
    console.log(`\n${count} primitive reference${count === 1 ? "" : "s"}. Primitives do not follow the theme; "the brand color" is --brand-color-primary.`);
    process.exit(1);
  }
  const skipped = copies.length ? `, ${copies.length} foundations cop${copies.length === 1 ? "y" : "ies"} skipped` : "";
  console.log(`nanaos-check-tokens: no color primitives referenced in ${files.length - copies.length} files (${index.primitives.size} primitives known${skipped}).`);
}

// npm links bins through node_modules/.bin, so compare real paths.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
