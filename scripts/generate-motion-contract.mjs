#!/usr/bin/env node
// Derived discovery: semantic policy + authored SCSS/capability dependencies +
// recipe metadata + authored pattern composition. No hand-maintained usage list.
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPatternGuides } from "./generate-pattern-contracts.mjs";
import { componentCatalogHref, patternCatalogHref } from "./lib/component-api-routing.mjs";
import { transitionPresets, transitionCompositions } from "../src/capabilities/motion/transitions/presets.mjs";
import { reactiveMotion } from "../src/capabilities/motion/transitions/reactive.mjs";
import { scrollMotion } from "../src/capabilities/motion/transitions/scroll-step.mjs";
import { pointerMotion } from "../src/capabilities/motion/transitions/pointer-light.mjs";
import { TRANSITION_TERMS, TRANSITION_ANATOMY, getTransitionTitle, getTransitionTerms } from "../src/catalog/pages/foundations/transitions-anatomy.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const policyPath = "src/foundations/semantics/motion/motion-policy.json";
const behaviorsPath = "src/foundations/semantics/motion/motion-behaviors.json";
const outputPath = "generated/contracts/motion.json";
const transitionAnatomyPath = "src/catalog/pages/foundations/transitions-anatomy.mjs";
const transitionAnatomyAxes = ["target", "scope", "composition", "effect"];
const sorted = (values) => [...new Set(values)].sort();
const clean = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
// The View Transition capability reads a longhand intent's private duration
// part; that read consumes the intent just as its composite would.
const referencedIntents = (source, names) => sorted([
  ...source.matchAll(/var\(--([a-z0-9-]+)/g),
  ...source.matchAll(/["'`]--([a-z0-9-]+)["'`]/g),
  ...source.matchAll(/var\(--_motion-([a-z0-9-]+)-duration\)/g),
].map((match) => match[1]).filter((name) => names.has(name)));

async function files(directory, suffix) {
  const result = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await files(file, suffix));
    else if (entry.name.endsWith(suffix)) result.push(file);
  }
  return result.sort();
}

async function resolveScss(from, specifier) {
  if (specifier.startsWith("sass:")) return null;
  const target = path.resolve(path.dirname(from), specifier);
  const candidates = [target, `${target}.scss`, path.join(path.dirname(target), `_${path.basename(target)}.scss`), path.join(target, "_index.scss")];
  for (const file of candidates) {
    try { if ((await fs.stat(file)).isFile()) return file; } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  throw new Error(`Unresolved SCSS dependency ${specifier} from ${from}`);
}

// A mixin body only runs where something includes it. An imported module
// contributes its top-level rules plus the mixins its importer includes
// (transitively), so a shared foundation that defines, say, an inline-link
// mixin does not lend that mixin's motion to every component importing it.
function splitMixins(source) {
  const mixins = new Map();
  let rest = "";
  let last = 0;
  const opener = /@mixin\s+([\w-]+)[^{;]*\{/g;
  let match;
  while ((match = opener.exec(source))) {
    let depth = 1;
    let index = opener.lastIndex;
    while (index < source.length && depth) {
      if (source[index] === "{") depth += 1;
      else if (source[index] === "}") depth -= 1;
      index += 1;
    }
    rest += source.slice(last, match.index);
    mixins.set(match[1], `${mixins.get(match[1]) ?? ""}\n${source.slice(opener.lastIndex, index - 1)}`);
    last = index;
    opener.lastIndex = index;
  }
  return { mixins, rest: rest + source.slice(last) };
}

const includedMixins = (source) => new Set([...source.matchAll(/@include\s+(?:[\w-]+\.)?([\w-]+)/g)].map((match) => match[1]));

function activeSource(source, included) {
  if (!included) return source;
  const { mixins, rest } = splitMixins(source);
  const kept = new Set();
  const queue = [...included, ...includedMixins(rest)];
  while (queue.length) {
    const name = queue.pop();
    if (kept.has(name) || !mixins.has(name)) continue;
    kept.add(name);
    queue.push(...includedMixins(mixins.get(name)));
  }
  return [rest, ...[...kept].map((name) => mixins.get(name))].join("\n");
}

export async function collectMotionIntents(file, names, seen = new Set(), included = null) {
  const key = included ? `${file}|${[...included].sort().join(",")}` : file;
  if (seen.has(key)) return [];
  seen.add(key);
  const source = clean(await fs.readFile(file, "utf8"));
  // The entry stylesheet counts whole; an imported module counts what runs.
  const active = activeSource(source, included);
  const intents = referencedIntents(active, names);
  const forward = new Set([...(included ?? []), ...includedMixins(active)]);
  // A shared capability can settle geometry with WAAPI/JS as well as CSS.
  // Its colocated runtime belongs to the same source boundary (e.g. reorder).
  // A folder's _index.scss owns every runtime file beside it. A named partial
  // in a folder of several capabilities owns only the runtime of its own name
  // (_pointer-light.scss and pointer-light.mjs), so a CSS-only partial such as
  // Loading pulse or Loading spin lends its importer no other capability's
  // intents.
  if (file.includes(`${path.sep}capabilities${path.sep}`)) {
    const partial = path.basename(file, ".scss").replace(/^_/, "");
    for (const entry of await fs.readdir(path.dirname(file), { withFileTypes: true })) {
      if (!entry.isFile() || !/\.(?:ts|js|mjs)$/.test(entry.name)) continue;
      if (partial !== "index" && entry.name.replace(/(?:\.d)?\.(?:ts|js|mjs)$/, "") !== partial) continue;
      intents.push(...referencedIntents(clean(await fs.readFile(path.join(path.dirname(file), entry.name), "utf8")), names));
    }
  }
  for (const [, specifier] of source.matchAll(/@(?:use|forward)\s+["']([^"']+)["']/g)) {
    const dependency = await resolveScss(file, specifier);
    if (dependency) intents.push(...await collectMotionIntents(dependency, names, seen, forward));
  }
  return sorted(intents);
}

// A reactive helper declares one default intent, or one per layer (Rolling
// text: an entering and a leaving layer play at the same time).
const reactiveIntents = (entry) => entry.intents ? Object.values(entry.intents) : [entry.intent];

// A recipe's interaction runtime (capabilities.interaction.runtime) owns
// motion outside the component's CSS. Follow its actual relative capability
// imports rather than maintaining a second consumer list.
async function importedCapabilityIntents(file, source, names, seen = new Set()) {
  if (seen.has(file)) return [];
  seen.add(file);
  const result = referencedIntents(source, names);
  for (const [, specifier] of source.matchAll(/\b(?:from\s*|import\s*\(?\s*)["'](\.[^"']+)["']/g)) {
    const dependency = path.resolve(path.dirname(file), specifier);
    if (!dependency.includes(`${path.sep}capabilities${path.sep}`) || !/\.(?:js|mjs|ts)$/.test(dependency)) continue;
    result.push(...await importedCapabilityIntents(dependency, clean(await fs.readFile(dependency, "utf8")), names, seen));
  }
  return sorted(result);
}

async function runtimeIntents(directory, names, { patternSlug } = {}) {
  const result = [];
  for (const extension of [".ts", ".js", ".mjs"]) {
    for (const file of await files(directory, extension)) {
      // Pattern demos are product examples, not additional package motion owners.
      if (patternSlug && ![`${patternSlug}.mjs`, `${patternSlug}.ts`, `${patternSlug}.js`].includes(path.basename(file))) continue;
      const source = clean(await fs.readFile(file, "utf8"));
      result.push(...referencedIntents(source, names));
      // Shared reactive helpers use a default semantic intent in their own
      // source. Derive consumer usage from the actual imported helper calls;
      // do not pretend data interpolation is a finite presence phase.
      if (/transitions\/(?:reactive|scroll-step|pointer-light|index)\.mjs/.test(source)) {
        for (const entry of [...Object.values(reactiveMotion), ...Object.values(scrollMotion), ...Object.values(pointerMotion)]) {
          if (new RegExp(`\\b${entry.export}\\s*\\(`).test(source)) result.push(...reactiveIntents(entry));
        }
      }
    }
  }
  return sorted(result);
}

export function validateMotionContract(document) {
  if (document.schemaVersion !== 1 || !document.version || !document.policy) throw new Error("Invalid motion contract header");
  const names = new Set(Object.keys(document.intents));
  const categories = new Set(Object.keys(document.categories));
  if (document.transitions) {
    for (const [id, entry] of Object.entries(document.transitions.presets)) {
      if (!categories.has(entry.category) || !entry.phases.length) throw new Error(`Invalid transition preset: ${id}`);
      for (const phase of entry.phases) {
        if (!["enter", "exit"].includes(phase) || !names.has(entry.intents[phase])) throw new Error(`Invalid transition phase: ${id}.${phase}`);
      }
    }
    for (const [id, entry] of Object.entries(document.transitions.compositions)) {
      for (const intent of entry.intents) if (!names.has(intent)) throw new Error(`Invalid transition composition intent: ${id}.${intent}`);
    }
    for (const [id, entry] of Object.entries(document.transitions.reactive ?? {})) {
      for (const intent of reactiveIntents(entry)) if (!names.has(intent)) throw new Error(`Invalid reactive motion intent: ${id}.${intent}`);
      if (!entry.export || !entry.source || !entry.label || !entry.description) throw new Error(`Invalid reactive motion helper: ${id}`);
    }
    for (const [id, entry] of Object.entries(document.transitions.scroll ?? {})) {
      for (const intent of reactiveIntents(entry)) {
        if (!names.has(intent)) throw new Error(`Invalid scroll motion intent: ${id}.${intent}`);
        if (["loop", "feedback"].includes(document.intents[intent].category)) throw new Error(`A scroll step cannot overshoot or loop: ${id}.${intent}`);
      }
      if (!entry.export || !entry.source || !entry.label || !entry.description) throw new Error(`Invalid scroll motion helper: ${id}`);
    }
    if (document.transitions.anatomy) {
      const { source, vocabulary, examples } = document.transitions.anatomy;
      if (!source || !Array.isArray(vocabulary) || !vocabulary.length || !examples || !Object.keys(examples).length) throw new Error("Invalid transition anatomy registry");
      const terms = new Map();
      for (const term of vocabulary) {
        if (!term.id || !term.label || !term.description || !transitionAnatomyAxes.includes(term.axis) || terms.has(term.id)) throw new Error(`Invalid transition anatomy term: ${term.id}`);
        terms.set(term.id, term);
      }
      const titles = new Set();
      for (const [id, entry] of Object.entries(examples)) {
        if (!entry.title || titles.has(entry.title) || !entry.anatomy?.selector || !entry.anatomy?.description) throw new Error(`Invalid transition anatomy example: ${id}`);
        titles.add(entry.title);
        const expected = [];
        for (const axis of transitionAnatomyAxes) {
          const values = entry.anatomy[axis];
          if (!Array.isArray(values) || new Set(values).size !== values.length || (["target", "effect"].includes(axis) && !values.length)) throw new Error(`Invalid transition anatomy axis: ${id}.${axis}`);
          for (const value of values) {
            if (terms.get(value)?.axis !== axis) throw new Error(`Invalid transition anatomy reference: ${id}.${axis}.${value}`);
            expected.push(value);
          }
        }
        if (!Array.isArray(entry.terms) || new Set(entry.terms).size !== entry.terms.length || JSON.stringify(sorted(entry.terms)) !== JSON.stringify(sorted(expected))) throw new Error(`Incorrect transition anatomy terms: ${id}`);
      }
    }
  }
  for (const [id, behavior] of Object.entries(document.behaviors ?? {})) {
    if (!categories.has(behavior.category) || behavior.status !== "guidance") throw new Error(`Invalid motion behavior: ${id}`);
    for (const [property, record] of Object.entries(behavior.nativeProperties ?? {})) {
      if (record.recommended && !record.values?.includes(record.recommended)) throw new Error(`Invalid motion behavior recommendation: ${id}.${property}`);
    }
    if (behavior.gestureAssist?.default !== "off" || behavior.gestureAssist?.owner !== "application") throw new Error(`Invalid motion gesture ownership: ${id}`);
  }
  for (const [key, control] of Object.entries(document.policy)) {
    if (!control.attribute?.startsWith("data-motion-") || !control.values?.includes(control.default)) throw new Error(`Invalid motion control: ${key}`);
  }
  for (const [id, category] of Object.entries(document.categories)) {
    for (const intent of category.intents) if (!names.has(intent) || document.intents[intent].category !== id) throw new Error(`Invalid category intent: ${id}.${intent}`);
  }
  for (const [intent, record] of Object.entries(document.intents)) {
    if (!categories.has(record.category) || !document.categories[record.category].intents.includes(intent)) throw new Error(`Unclassified motion intent: ${intent}`);
    for (const primitive of [record.duration, record.easing, record.standardEasing].filter((value) => value?.startsWith("--"))) {
      if (!document.primitives?.[primitive]) throw new Error(`Missing motion primitive: ${intent}.${primitive}`);
    }
  }
  for (const kind of ["components", "patterns"]) {
    for (const [slug, consumer] of Object.entries(document[kind])) {
      for (const intent of consumer.intents) if (!names.has(intent)) throw new Error(`Unknown motion intent: ${slug}.${intent}`);
      const expected = sorted(consumer.intents.map((intent) => document.intents[intent].category));
      if (JSON.stringify(expected) !== JSON.stringify(consumer.categories)) throw new Error(`Incorrect motion categories: ${slug}`);
      for (const component of consumer.components ?? []) if (!document.components[component]) throw new Error(`Unknown motion component dependency: ${slug}.${component}`);
    }
  }
  return document;
}

export async function createMotionContract(repoRoot = root) {
  const readJson = async (file) => JSON.parse(await fs.readFile(path.join(repoRoot, file), "utf8"));
  const policy = await readJson(policyPath);
  const behaviors = await readJson(behaviorsPath);
  const { version } = await readJson("package.json");
  const primitiveSource = clean(await fs.readFile(path.join(repoRoot, "src/foundations/primitives/motion/_index.scss"), "utf8"));
  const primitives = Object.fromEntries([...primitiveSource.matchAll(/(--(?:duration|easing)-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
  const names = new Set(Object.keys(policy.intents));
  const classify = (intents) => sorted(intents.map((intent) => policy.intents[intent].category));
  const components = {};
  for (const file of await files(path.join(repoRoot, "generated/registry"), ".json")) {
    const recipe = JSON.parse(await fs.readFile(file, "utf8"));
    const slug = recipe.slug ?? path.basename(file, ".json");
    if (!recipe.tag || !recipe.source) continue;
    // A generated element interface does not move its Pattern into Components.
    // Pattern runtime, styles, and dependencies are discovered from guides below.
    if (recipe.owner === "pattern") continue;
    const folder = path.join(repoRoot, "src/components", slug);
    const intents = await runtimeIntents(folder, names);
    const capability = recipe.capabilities?.interaction?.runtime;
    if (typeof capability === "string" && capability.startsWith("src/capabilities/")) {
      const source = path.join(repoRoot, capability);
      intents.push(...await importedCapabilityIntents(source, clean(await fs.readFile(source, "utf8")), names));
    }
    for (const source of await files(folder, ".scss")) intents.push(...await collectMotionIntents(source, names));
    for (const phase of Object.values(recipe.capabilities?.motion ?? {})) {
      if (phase?.semantic === "overlay-presence") intents.push("overlay-enter-150", "overlay-exit-150");
      else if (names.has(phase?.semantic)) intents.push(phase.semantic);
    }
    const catalogHref = componentCatalogHref({ ...recipe, slug });
    components[slug] = { name: recipe.name, tag: recipe.tag, ...(catalogHref ? { catalogHref } : {}), categories: classify(intents), intents: sorted(intents), source: recipe.source };
  }
  const guides = await readPatternGuides(repoRoot);
  const patterns = {};
  async function resolvePattern(slug, parents = []) {
    if (patterns[slug]) return patterns[slug];
    if (parents.includes(slug)) throw new Error(`Cyclic motion pattern dependencies: ${[...parents, slug].join(" -> ")}`);
    const guide = guides[slug];
    if (!guide) throw new Error(`Missing pattern dependency: ${slug}`);
    const componentIds = [...(guide["components-used"] ?? [])];
    const intents = await runtimeIntents(path.join(repoRoot, "src/patterns", slug), names, { patternSlug: slug });
    for (const dependency of guide.adoption?.dependencies?.patterns ?? []) {
      const inherited = await resolvePattern(dependency, [...parents, slug]);
      componentIds.push(...inherited.components);
      intents.push(...inherited.intents);
    }
    for (const source of await files(path.join(repoRoot, "src/patterns", slug), ".scss")) intents.push(...await collectMotionIntents(source, names));
    for (const id of componentIds) {
      if (!components[id]) throw new Error(`Unknown pattern component: ${slug}.${id}`);
      intents.push(...components[id].intents);
    }
    const catalogHref = patternCatalogHref(slug);
    return patterns[slug] = { name: guide.name, ...(catalogHref ? { catalogHref } : {}), categories: classify(intents), intents: sorted(intents), components: sorted(componentIds), source: `src/patterns/${slug}/${slug}.guide.json` };
  }
  for (const slug of Object.keys(guides).sort()) await resolvePattern(slug);
  return validateMotionContract({
    $schema: "../schemas/motion.schema.json",
    _note: "Generated by scripts/generate-motion-contract.mjs. Usage includes potential states from SCSS imports and declared component/pattern dependencies; it does not imply every state animates at once.",
    schemaVersion: 1, version,
    policy: policy.controls, categories: policy.categories, primitives, intents: policy.intents, behaviors,
    transitions: {
      source: "src/capabilities/motion/transitions/presets.mjs",
      import: "nanaos/capabilities/transitions",
      presets: transitionPresets, compositions: transitionCompositions, reactive: reactiveMotion, scroll: scrollMotion, pointer: pointerMotion,
      anatomy: {
        source: transitionAnatomyPath,
        vocabulary: TRANSITION_TERMS,
        examples: Object.fromEntries(Object.entries(TRANSITION_ANATOMY).map(([id, anatomy]) => [id, {
          title: getTransitionTitle(id), terms: getTransitionTerms(id), anatomy,
        }])),
      },
    },
    components, patterns: Object.fromEntries(Object.entries(patterns).sort(([a], [b]) => a.localeCompare(b))),
  });
}

export async function buildMotionContract({ repoRoot = root } = {}) {
  const document = await createMotionContract(repoRoot);
  const text = `${JSON.stringify(document, null, 2)}\n`;
  const target = path.join(repoRoot, outputPath);
  let current;
  try { current = await fs.readFile(target, "utf8"); } catch (error) { if (error.code !== "ENOENT") throw error; }
  if (current !== text) { await fs.mkdir(path.dirname(target), { recursive: true }); await fs.writeFile(target, text); }
  return document;
}

export async function main() {
  const document = await buildMotionContract();
  console.log(`Motion contract: ${Object.keys(document.components).length} components, ${Object.keys(document.patterns).length} patterns, ${Object.keys(document.categories).length} categories.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
