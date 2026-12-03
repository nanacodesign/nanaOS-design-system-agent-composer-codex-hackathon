#!/usr/bin/env node
// Pattern discovery is derived from authored guides, separately from components.
// No catalog runtime or repository-only example is required by this contract.
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveContentBlockGuide } from "./lib/content-block-metadata.mjs";
import { createPatternReconciliation, validateAuthoredPatternReconciliation, validateReconciliation } from "./lib/reconciliation.mjs";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validatePatternContract(document) {
  const fail = location => { throw new Error(`Invalid pattern metadata: ${location}`); };
  const text = (value, location) => { if (typeof value !== "string" || !value.trim()) fail(location); };
  const object = (value, location) => { if (!value || typeof value !== "object" || Array.isArray(value)) fail(location); };
  const closed = (value, keys, location) => {
    object(value, location);
    const unknown = Object.keys(value).filter(key => !keys.includes(key));
    if (unknown.length) fail(`${location} (unknown fields: ${unknown.join(", ")})`);
  };
  const array = (value, location) => { if (!Array.isArray(value)) fail(location); };
  const texts = (values, location, slugs = false) => {
    array(values, location);
    values.forEach(value => { text(value, location); if (slugs && !slugPattern.test(value)) fail(location); });
    if (new Set(values).size !== values.length) fail(`${location} (duplicates)`);
  };
  closed(document, ["$schema", "$description", "_note", "version", "patterns"], "document");
  if (!/^\d+\.\d+\.\d+(?:[-+].+)?$/.test(document.version)) fail("version");
  object(document.patterns, "patterns");
  if (!Object.keys(document.patterns).length) fail("patterns (empty)");
  for (const [id, pattern] of Object.entries(document.patterns)) {
    closed(pattern, ["id", "kind", "name", "description", "scope", "intent", "intents", "composition", "dependencies", "options", "runtime", "productOwnedSlots", "examples", "reconciliation", "guide", "webComponent"], id);
    if (!slugPattern.test(id) || pattern.id !== id || pattern.kind !== "pattern") fail(id);
    for (const key of ["name", "description", "scope", "intent"]) text(pattern[key], `${id}.${key}`);
    texts(pattern.intents, `${id}.intents`, true);
    if (!pattern.intents.length) fail(`${id}.intents (empty)`);
    closed(pattern.composition, ["root", "requiredAnatomy", "conditions", "trees", "anatomy"], `${id}.composition`);
    if (pattern.composition.root !== null) text(pattern.composition.root, `${id}.composition.root`);
    array(pattern.composition.requiredAnatomy, `${id}.composition.requiredAnatomy`);
    for (const row of pattern.composition.requiredAnatomy) {
      closed(row, ["selector", "description"], `${id}.composition.requiredAnatomy`);
      text(row.selector, `${id}.composition.requiredAnatomy.selector`);
      text(row.description, `${id}.composition.requiredAnatomy.description`);
    }
    array(pattern.composition.conditions, `${id}.composition.conditions`);
    for (const row of pattern.composition.conditions) {
      closed(row, ["when", "required"], `${id}.composition.conditions`);
      text(row.when, `${id}.composition.conditions.when`);
      texts(row.required, `${id}.composition.conditions.required`);
      if (!row.required.length) fail(`${id}.composition.conditions.required (empty)`);
    }
    array(pattern.composition.trees, `${id}.composition.trees`);
    for (const tree of pattern.composition.trees) {
      closed(tree, ["name", "description", "lines"], `${id}.composition.trees`);
      text(tree.name, `${id}.composition.trees.name`);
      text(tree.description, `${id}.composition.trees.description`);
      array(tree.lines, `${id}.composition.trees.lines`);
      tree.lines.forEach(line => text(line, `${id}.composition.trees.lines`));
    }
    object(pattern.composition.anatomy, `${id}.composition.anatomy`);
    closed(pattern.dependencies, ["components", "capabilities", "patterns"], `${id}.dependencies`);
    for (const key of ["components", "capabilities", "patterns"]) texts(pattern.dependencies[key], `${id}.dependencies.${key}`, key !== "capabilities");
    array(pattern.options, `${id}.options`);
    pattern.options.forEach(option => text(option.name, `${id}.options.name`));
    if (pattern.runtime !== null) {
      closed(pattern.runtime, ["import", "export", "setup", "cleanup", "ownership", "requiredWhen"], `${id}.runtime`);
      for (const key of ["import", "export", "setup", "cleanup", "ownership"]) text(pattern.runtime[key], `${id}.runtime.${key}`);
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(pattern.runtime.export)) fail(`${id}.runtime.export`);
      texts(pattern.runtime.requiredWhen, `${id}.runtime.requiredWhen`);
    }
    array(pattern.productOwnedSlots, `${id}.productOwnedSlots`);
    for (const slot of pattern.productOwnedSlots) {
      closed(slot, ["name", "selector", "required", "description"], `${id}.productOwnedSlots`);
      for (const key of ["name", "selector", "description"]) text(slot[key], `${id}.productOwnedSlots.${key}`);
      if (typeof slot.required !== "boolean") fail(`${id}.productOwnedSlots.required`);
    }
    array(pattern.examples, `${id}.examples`);
    for (const example of pattern.examples) {
      closed(example, ["name", "format", "path"], `${id}.examples`);
      text(example.name, `${id}.examples.name`);
      text(example.path, `${id}.examples.path`);
      if (!/^patterns\/[a-z0-9-]+\/examples\/[^.][^\\]*$/.test(example.path)) fail(`${id}.examples.path`);
      if (!["html", "tsx", "jsx", "js"].includes(example.format)) fail(`${id}.examples.format`);
    }
    validateReconciliation(pattern.reconciliation, `${id}.reconciliation`, fail);
    object(pattern.guide, `${id}.guide`);
    for (const key of ["name", "description", "intent"]) text(pattern.guide[key], `${id}.guide.${key}`);
    if (pattern.webComponent) {
      const contract = pattern.webComponent;
      object(contract, `${id}.webComponent`);
      if (contract.owner !== "pattern" || !/^n-[a-z0-9-]+$/.test(contract.tag)) fail(`${id}.webComponent.owner/tag`);
      if (contract.source !== `src/patterns/${id}/${id}.recipe.ts`) fail(`${id}.webComponent.source`);
      array(contract.props, `${id}.webComponent.props`);
      object(contract.slots, `${id}.webComponent.slots`);
      object(contract.defaults, `${id}.webComponent.defaults`);
      const names = new Set();
      for (const prop of contract.props) {
        text(prop.name, `${id}.webComponent.props.name`);
        if (prop.binding === "runtime") {
          if (prop.attribute !== null) fail(`${id}.webComponent.props.attribute (runtime properties have no HTML attribute)`);
        } else text(prop.attribute, `${id}.webComponent.props.attribute`);
        if (names.has(prop.name)) fail(`${id}.webComponent.props (duplicate ${prop.name})`);
        names.add(prop.name);
        const option = pattern.options.find(option => option.name === prop.name);
        if (!option || JSON.stringify(option.type) !== JSON.stringify(prop.type) || option.default !== prop.default || contract.defaults[prop.name] !== prop.default) fail(`${id}.webComponent.props.${prop.name} (guide drift)`);
      }
    }
  }
}

// Structural reconciliation fields derive from the existing contract and the
// pattern stylesheet; authored guides supply only semantic intent.
export async function readPatternStyleClasses(root = repoRoot) {
  const classes = {};
  const base = path.join(root, "src/patterns");
  for (const entry of await fs.readdir(base, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const source = await fs.readFile(path.join(base, entry.name, "_index.scss"), "utf8").catch(() => "");
    classes[entry.name] = [...new Set([...source.matchAll(/(?:^|[\s,{}>+~(])\.([a-z][a-z0-9-]*)(?![\w-])/gm)].map(match => match[1]))];
  }
  return classes;
}

export async function readPatternGuides(root = repoRoot) {
  const base = path.join(root, "src/patterns");
  const files = [];
  async function visit(directory) {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (entry.name.endsWith(".guide.json")) files.push(file);
    }
  }
  await visit(base);
  const guides = {};
  for (const file of files) {
    const id = path.basename(file, ".guide.json");
    if (!slugPattern.test(id) || guides[id]) throw new Error(`Invalid or duplicate pattern id: ${id}`);
    guides[id] = resolveContentBlockGuide(JSON.parse(await fs.readFile(file, "utf8")));
  }
  return guides;
}

export async function readPatternInterfaces(root = repoRoot) {
  const interfaces = {};
  const base = path.join(root, "src/patterns");
  for (const entry of await fs.readdir(base, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(base, entry.name, `${entry.name}.contract.json`);
    const source = await fs.readFile(file, "utf8").catch(error => error.code === "ENOENT" ? null : Promise.reject(error));
    if (!source) continue;
    const contract = JSON.parse(source);
    if (contract.owner === "pattern") interfaces[entry.name] = contract;
  }
  return interfaces;
}

export function createPatternContract(guides, version, styleClasses = {}, interfaces = {}) {
  const patterns = Object.fromEntries(Object.entries(guides).sort(([a], [b]) => a.localeCompare(b)).map(([id, guide]) => {
    const adoption = guide.adoption ?? {};
    const options = [...(guide.props ?? []), ...(adoption.options ?? [])];
    // Pattern recipes may add their host-only options (data objects, labels,
    // and lifecycle settings). Guide-defined values remain authoritative.
    for (const prop of interfaces[id]?.props ?? []) {
      const index = options.findIndex(option => option.name === prop.name);
      if (index < 0) options.push(prop);
      else if (options[index].default === undefined && prop.default !== undefined) {
        options[index] = { ...options[index], default: prop.default };
      }
    }
    return [id, {
      id,
      kind: "pattern",
      name: guide.name,
      description: guide.description,
      scope: guide.scope,
      intent: guide.intent,
      intents: [...new Set([id, ...(adoption.intents ?? [])])],
      composition: {
        root: adoption.composition?.root ?? null,
        requiredAnatomy: adoption.composition?.requiredAnatomy ?? [],
        conditions: adoption.composition?.conditions ?? [],
        trees: guide.compositionTrees ?? [],
        anatomy: guide.guidelines?.anatomy ?? {},
      },
      dependencies: {
        components: guide["components-used"] ?? [],
        capabilities: guide["capabilities-used"] ?? [],
        patterns: adoption.dependencies?.patterns ?? [],
      },
      options,
      runtime: adoption.runtime ?? null,
      productOwnedSlots: adoption.productOwnedSlots ?? [],
      examples: adoption.examples ?? [],
      reconciliation: createPatternReconciliation({
        id,
        guide,
        options: [...(guide.props ?? []), ...(adoption.options ?? [])],
        dependencies: guide["components-used"] ?? [],
        compositionRoot: adoption.composition?.root ?? null,
        patternStyleClasses: styleClasses[id] ?? [],
      }),
      guide,
      ...(interfaces[id] ? { webComponent: interfaces[id] } : {}),
    }];
  }));
  return {
    $schema: "../schemas/patterns.schema.json",
    $description: "Published composition patterns. Search intents before inventing product UI; patterns remain distinct from component exports. Empty adoption fields mean the authored guide has not declared structured metadata, not that behavior or accessibility is unnecessary.",
    _note: "Generated from src/patterns/**/*.guide.json by scripts/generate-pattern-contracts.mjs. Do not hand-edit.",
    version,
    patterns,
  };
}

export async function validatePatternReferences(document, components, root = repoRoot) {
  const packageJson = JSON.parse(await fs.readFile(path.join(root, "package.json"), "utf8"));
  const patternTags = new Set(Object.values(document.patterns).map(pattern => pattern.webComponent?.tag).filter(Boolean));
  for (const [id, pattern] of Object.entries(document.patterns)) {
    if (pattern.id !== id) throw new Error(`Pattern key ${id} does not match id ${pattern.id}`);
    for (const component of pattern.dependencies.components) {
      if (!components[component]) throw new Error(`${id}: component dependency ${component} is not published`);
    }
    for (const dependency of pattern.dependencies.patterns) {
      if (!document.patterns[dependency]) throw new Error(`${id}: pattern dependency ${dependency} is not published`);
    }
    const options = pattern.options.map(option => option.name);
    if (new Set(options).size !== options.length) throw new Error(`${id}: duplicate option name`);
    if (pattern.runtime) {
      const prefix = `${packageJson.name}/`;
      if (!pattern.runtime.import.startsWith(prefix)) throw new Error(`${id}: runtime import must use the published package`);
      const exported = packageJson.exports[`./${pattern.runtime.import.slice(prefix.length)}`];
      const target = typeof exported === "string" ? exported : exported?.default;
      if (!target?.startsWith("./patterns/")) throw new Error(`${id}: runtime import is not a published pattern export`);
      const source = await fs.readFile(path.join(root, "src", target.slice(2)), "utf8");
      if (!new RegExp(`export\\s+(?:async\\s+)?function\\s+${pattern.runtime.export}\\b`).test(source)) {
        throw new Error(`${id}: runtime export ${pattern.runtime.export} does not exist in source`);
      }
    }
    const optionNames = new Set(options);
    for (const binding of pattern.reconciliation.bindings) {
      if (!optionNames.has(binding.option)) throw new Error(`${id}: reconciliation binding ${binding.option} is not a declared option`);
    }
    for (const recommendation of pattern.reconciliation.recommendations) {
      if (!document.patterns[recommendation.pattern]) throw new Error(`${id}: recommended pattern ${recommendation.pattern} is not published`);
    }
    for (const tag of [...pattern.reconciliation.registration.consumer, ...pattern.reconciliation.registration.pattern]) {
      const slug = tag.slice(2);
      if (!components[slug] && !patternTags.has(tag)) throw new Error(`${id}: registration tag ${tag} is not a published component or pattern interface`);
    }
    for (const example of pattern.examples) {
      if (!example.path.startsWith(`patterns/${id}/examples/`) || example.path.split("/").includes("..")) {
        throw new Error(`${id}: example must be a portable published patterns/${id}/examples/ path`);
      }
      await fs.access(path.join(root, "src", example.path));
    }
  }
}

export async function generatePatternContracts(root = repoRoot) {
  const guides = await readPatternGuides(root);
  const packageJson = JSON.parse(await fs.readFile(path.join(root, "package.json"), "utf8"));
  const componentDocument = JSON.parse(await fs.readFile(path.join(root, "generated/contracts/components.json"), "utf8"));
  for (const [id, guide] of Object.entries(guides)) validateAuthoredPatternReconciliation(id, guide);
  const document = createPatternContract(guides, packageJson.version, await readPatternStyleClasses(root), await readPatternInterfaces(root));
  validatePatternContract(document);
  await validatePatternReferences(document, componentDocument.components, root);
  const out = path.join(root, "generated/contracts/patterns.json");
  const output = `${JSON.stringify(document, null, 2)}\n`;
  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(`${out}.tmp`, output);
  await fs.rename(`${out}.tmp`, out);
  return document;
}

export async function main() {
  const document = await generatePatternContracts(repoRoot);
  console.error(`[generate-pattern-contracts] wrote ${Object.keys(document.patterns).length} patterns`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length) throw new Error(`Unknown option: ${args.join(" ")}`);
  main().catch(error => {
    console.error("[generate-pattern-contracts] FAILED", error);
    process.exitCode = 1;
  });
}
