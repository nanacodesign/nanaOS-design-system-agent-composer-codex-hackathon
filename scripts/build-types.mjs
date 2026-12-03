#!/usr/bin/env node
// Emits the package's TypeScript declarations.
//   1. dist/types/**: a declaration-only compile of src (tsconfig.types.json),
//      plus the authored .d.mts files copied beside their modules so NodeNext
//      consumers resolve pattern runtimes without src/.
//   2. packages/react-types/**: declarations for the React adapters, compiled in
//      an isolated staging directory that holds only the adapter sources and the
//      web-components declarations, so no consumer tsc ever walks into src/.
import { promises as fs, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);
const log = (message) => console.error(`[build-types] ${message}`);
const tscBin = r("node_modules/.bin/tsc");

const TYPES_DIR = r("dist/types");
const REACT_DIR = r("packages/react");
const REACT_TYPES_DIR = r("packages/react-types");
const WC_DIR = r("packages/web-components");
// Inside node_modules/.cache so `react` / `@types/react` resolve by walking up.
const STAGE = r("node_modules/.cache/nanaos-react-dts");

async function declarationFiles(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true }).catch(() => [])) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await declarationFiles(file)));
    else if (/\.d\.(?:ts|mts)$/.test(entry.name)) files.push(file);
  }
  return files;
}

function replaceRanges(source, changes) {
  for (const change of changes.sort((a, b) => b.start - a.start)) {
    source = source.slice(0, change.start) + change.text + source.slice(change.end);
  }
  return source;
}

// Relative import specifiers in emitted declarations gain the extension that
// resolves at runtime for NodeNext consumers (.js for .d.ts, .mjs for .d.mts).
async function normalizeTypeImports(files) {
  for (const file of files) {
    const source = await fs.readFile(file, "utf8");
    const syntax = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const changes = [];
    function visit(node) {
      if (ts.isStringLiteral(node) && (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent) || (ts.isLiteralTypeNode(node.parent) && ts.isImportTypeNode(node.parent.parent)))) {
        let specifier = node.text;
        if (specifier.startsWith(".") && !/\.[cm]?js$/.test(specifier)) {
          const absolute = path.resolve(path.dirname(file), specifier);
          if (existsSync(`${absolute}.d.ts`)) specifier += ".js";
          else if (existsSync(`${absolute}.d.mts`)) specifier += ".mjs";
          else if (existsSync(path.join(absolute, "index.d.ts"))) specifier = `${specifier}/index.js`;
          else if (existsSync(path.join(absolute, "index.d.mts"))) specifier = `${specifier}/index.mjs`;
        }
        if (specifier !== node.text) changes.push({ start: node.getStart(syntax), end: node.end, text: JSON.stringify(specifier) });
      }
      ts.forEachChild(node, visit);
    }
    visit(syntax);
    if (changes.length) await fs.writeFile(file, replaceRanges(source, changes));
  }
}

async function copyMatching(srcDir, destDir, predicate) {
  await fs.mkdir(destDir, { recursive: true });
  let count = 0;
  for (const entry of await fs.readdir(srcDir, { withFileTypes: true })) {
    if (!entry.isFile() || !predicate(entry.name)) continue;
    await fs.copyFile(path.join(srcDir, entry.name), path.join(destDir, entry.name));
    count += 1;
  }
  return count;
}

const isReactSource = (name) => (name.endsWith(".tsx") || name === "index.ts") && !name.endsWith(".d.ts");
const isDeclaration = (name) => name.endsWith(".d.ts");

function runTsc(args, cwd) {
  try {
    execFileSync(tscBin, args, { cwd, stdio: "pipe" });
  } catch (error) {
    const output = `${error.stdout ?? ""}${error.stderr ?? ""}`.trim();
    throw new Error(`tsc ${args.join(" ")} failed${output ? `:\n${output}` : ""}`);
  }
}

async function emitSourceTypes() {
  await fs.rm(TYPES_DIR, { recursive: true, force: true });
  runTsc(["-p", r("tsconfig.types.json")], repoRoot);
  const sourceRoot = r("src");
  let copied = 0;
  for (const file of (await declarationFiles(sourceRoot)).filter((file) => file.endsWith(".d.mts"))) {
    const relative = path.relative(sourceRoot, file);
    const target = path.join(TYPES_DIR, relative);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, `// AUTO-GENERATED from src/${relative.replaceAll(path.sep, "/")}. Do not edit by hand.\n${await fs.readFile(file, "utf8")}`);
    copied += 1;
  }
  await normalizeTypeImports([...(await declarationFiles(TYPES_DIR)), ...(await declarationFiles(WC_DIR))]);
  log(`emitted dist/types (${(await declarationFiles(TYPES_DIR)).length} declarations, ${copied} authored .d.mts copied)`);
}

async function pruneStaleReactDeclarations() {
  await fs.mkdir(REACT_TYPES_DIR, { recursive: true });
  const active = new Set((await fs.readdir(REACT_DIR)).filter(isReactSource).map((name) => name.replace(/\.tsx?$/, ".d.ts")));
  let removed = 0;
  for (const entry of await fs.readdir(REACT_TYPES_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || !isDeclaration(entry.name) || active.has(entry.name)) continue;
    await fs.unlink(path.join(REACT_TYPES_DIR, entry.name));
    removed += 1;
  }
  if (removed) log(`removed ${removed} stale React declaration file(s)`);
}

async function emitReactTypes() {
  await pruneStaleReactDeclarations();
  await fs.rm(STAGE, { recursive: true, force: true });
  await fs.mkdir(path.join(STAGE, "react"), { recursive: true });
  await fs.mkdir(path.join(STAGE, "web-components"), { recursive: true });
  const sources = await copyMatching(REACT_DIR, path.join(STAGE, "react"), isReactSource);
  // Only the web-components declarations, never implementation modules.
  const declarations = await copyMatching(WC_DIR, path.join(STAGE, "web-components"), isDeclaration);
  // The staged declarations import ../../dist/types; mirror that path.
  await fs.symlink(TYPES_DIR, path.join(STAGE, "..", "nanaos-react-dts-types"), "dir").catch(() => {});
  const tsconfig = {
    compilerOptions: {
      target: "ES2022",
      lib: ["ES2022", "DOM", "DOM.Iterable"],
      jsx: "react-jsx",
      module: "ESNext",
      moduleResolution: "bundler",
      declaration: true,
      emitDeclarationOnly: true,
      skipLibCheck: true,
      strict: true,
      esModuleInterop: true,
      rootDir: "react",
      outDir: "out",
      paths: { "../../dist/types/*": [path.join(TYPES_DIR, "*")] },
    },
    include: ["react/*.tsx", "react/index.ts"],
  };
  await fs.writeFile(path.join(STAGE, "tsconfig.json"), JSON.stringify(tsconfig, null, 2));
  runTsc(["-p", path.join(STAGE, "tsconfig.json")], STAGE);
  const outDir = path.join(STAGE, "out");
  const emitted = (await fs.readdir(outDir).catch(() => [])).filter(isDeclaration);
  if (emitted.length < sources) throw new Error(`Expected >= ${sources} React declarations, emitted ${emitted.length}.`);
  for (const name of emitted) await fs.copyFile(path.join(outDir, name), path.join(REACT_TYPES_DIR, name));
  await normalizeTypeImports(await declarationFiles(REACT_TYPES_DIR));
  for (const entry of await fs.readdir(REACT_DIR, { withFileTypes: true })) {
    if (entry.isFile() && isDeclaration(entry.name)) await fs.unlink(path.join(REACT_DIR, entry.name));
  }
  await fs.rm(STAGE, { recursive: true, force: true });
  log(`staged ${sources} React sources + ${declarations} web-component declarations; wrote ${emitted.length} React declarations`);
}

await emitSourceTypes();
await emitReactTypes();
