import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = "src/foundations/semantics/motion/motion-policy.json";
export const motionPolicy = JSON.parse(await readFile(path.join(root, source), "utf8"));
const { controls, categories, intents } = motionPolicy;
for (const control of Object.values(controls)) {
  if (!control.values.includes(control.default)) throw new Error(`Invalid motion default: ${control.attribute}`);
  if (control.factors && control.values.some((value) => !(control.factors[value] > 0))) throw new Error(`Invalid motion factors: ${control.attribute}`);
}
for (const [name, intent] of Object.entries(intents)) {
  if (!categories[intent.category]?.intents.includes(name) || !/^--duration-\d+$/.test(intent.duration)) throw new Error(`Invalid motion intent: ${name}`);
  for (const easing of [intent.easing, intent.standardEasing].filter(Boolean)) {
    if (easing !== "linear" && !/^--easing-(?:inout-)?\d+$/.test(easing)) throw new Error(`Invalid motion easing: ${name}`);
  }
  if ("longhands" in intent && typeof intent.longhands !== "boolean") throw new Error(`Invalid motion longhands flag: ${name}`);
  // Every semantic motion token is "--{intent}-{N}": N is its duration
  // primitive at data-motion-duration="100", so the name predicts the value
  // (canon, tokens). There are no bare names and no aliases.
  const numbered = /^(.+)-(\d+)$/.exec(name);
  if (!numbered) throw new Error(`Motion intent ${name} must end in its duration: --${name}-{N}`);
  if (intent.duration !== `--duration-${numbered[2]}`) throw new Error(`Motion intent ${name} must reference --duration-${numbered[2]}, not ${intent.duration}`);
  if (/-(quick|paced|base|slow|fast)-\d+$/.test(name)) throw new Error(`Motion intent ${name}: a size word is not a value; name the step by its duration (canon, tokens)`);
  if ("default" in intent && intent.default !== true) throw new Error(`Motion intent ${name}: default is either true or absent`);
}
// A family with more than one step marks exactly one default (the catalog
// shows it); a single step is its own default.
const familyOf = (name) => name.replace(/-\d+$/, "");
const families = new Map();
for (const name of Object.keys(intents)) families.set(familyOf(name), [...(families.get(familyOf(name)) ?? []), name]);
const intentDefaults = {};
for (const [family, names] of families) {
  const marked = names.filter((name) => intents[name].default);
  if (names.length > 1 && marked.length !== 1) throw new Error(`Motion family ${family} needs exactly one default among ${names.join(", ")}`);
  if (names.length === 1 && marked.length) throw new Error(`Motion family ${family} has one step; do not mark it default`);
  intentDefaults[family] = marked[0] ?? names[0];
}
for (const [category, detail] of Object.entries(categories)) {
  for (const name of detail.intents) if (intents[name]?.category !== category) throw new Error(`Invalid category membership: ${category}/${name}`);
}

const FACTOR_CONTROLS = [["duration", "--_motion-speed-factor"], ["loopDuration", "--_motion-loop-factor"]];
const inheritedAttribute = (attribute) => attribute.replace("data-motion-", "data-motion-inherited-");
const cssValue = (value) => value.startsWith("--") ? `var(${value})` : value;
const schemeIntents = Object.entries(intents).filter(([, intent]) => intent.standardEasing);
const header = `// AUTO-GENERATED from ${source}. Do not edit.\n`;
const selectors = [":root", ...Object.values(controls).flatMap(({ attribute }) => [`[${attribute}]`, `[${inheritedAttribute(attribute)}]`])];
const lines = [header, "/* stylelint-disable custom-property-pattern -- Private inheritance plumbing intentionally uses an underscore and is excluded from public token discovery. */", "// Private policy plumbing; these are not public design tokens.", ":root {", "  --_motion-speed-factor: 1;", "  --_motion-loop-factor: 1;"];
for (const [name, intent] of schemeIntents) lines.push(`  --_motion-${name}-easing: ${cssValue(intent.easing)};`);
lines.push("}", "");
// Portal context has lower priority than an authored setting on the same node.
for (const inherited of [true, false]) {
  for (const scheme of controls.scheme.values) {
    const attribute = inherited ? inheritedAttribute(controls.scheme.attribute) : controls.scheme.attribute;
    lines.push(`[${attribute}="${scheme}"] {`);
    for (const [name, intent] of schemeIntents) lines.push(`  --_motion-${name}-easing: ${cssValue(scheme === "standard" ? intent.standardEasing : intent.easing)};`);
    lines.push("}", "");
  }
  for (const [key, variable] of FACTOR_CONTROLS) {
    const control = controls[key];
    const attribute = inherited ? inheritedAttribute(control.attribute) : control.attribute;
    for (const value of control.values) lines.push(`[${attribute}="${value}"] { ${variable}: ${control.factors[value]}; }`);
    lines.push("");
  }
}
lines.push("// Re-resolve composites at every boundary so independent scope axes compose.", `${selectors.join(",\n")} {`);
// Browser-generated animations (View Transition pseudo-elements) own their
// keyframe names, so an `animation` shorthand would erase them. Longhand intents
// also publish private duration/easing parts for the motion capability that
// applies them; component and pattern CSS still consumes the composite only.
const longhandIntents = Object.entries(intents).filter(([, intent]) => intent.longhands);
for (const [name, intent] of Object.entries(intents)) {
  const factor = intent.category === "loop" ? "--_motion-loop-factor" : "--_motion-speed-factor";
  const easing = intent.standardEasing ? `var(--_motion-${name}-easing)` : cssValue(intent.easing);
  lines.push(`  --${name}: calc(var(${intent.duration}) * var(${factor})) ${easing};`);
  if (!intent.longhands) continue;
  lines.push(`  --_motion-${name}-duration: calc(var(${intent.duration}) * var(${factor}));`);
  if (!intent.standardEasing) lines.push(`  --_motion-${name}-easing: ${easing};`);
}
// Reduced motion rebinds every intent to the reserved zero primitive, so
// `--duration-0` is the one duration bound by accessibility rather than policy.
lines.push(
  "}", "", "@mixin reduced-intents {",
  ...Object.keys(intents).map((name) => `  --${name}: var(--duration-0) linear !important;`),
  ...longhandIntents.flatMap(([name]) => [`  --_motion-${name}-duration: var(--duration-0) !important;`, `  --_motion-${name}-easing: linear !important;`]),
  "  --interaction-press-scale: 1 !important;",
  "  --interaction-media-hover-scale: 1 !important;", "}", "",
);
// Catalog page modules are served without TypeScript transforms, so the same
// registry values are also emitted as plain ESM for browser-side catalog code.
// Intent → category lets runtimes refuse a binding the category forbids (a
// feedback overshoot on an exit, a loop on a finite phase) without a second
// registry.
const intentCategories = Object.fromEntries(Object.entries(intents).map(([name, intent]) => [name, intent.category]));
const outputs = new Map([
  ["src/foundations/semantics/motion/_policy.generated.scss", lines.join("\n")],
  ["src/capabilities/motion/policy-values.ts", `${header}\nexport const MOTION_POLICY_CONTROLS = ${JSON.stringify(controls, null, 2)} as const;\n\nexport const MOTION_INTENT_CATEGORIES = ${JSON.stringify(intentCategories, null, 2)} as const;\n\n/** The default step of each intent family (a family with one step is its own default). */\nexport const MOTION_INTENT_DEFAULTS = ${JSON.stringify(intentDefaults, null, 2)} as const;\n`],
  ["src/capabilities/motion/policy-values.mjs", `${header}\nexport const MOTION_POLICY_CONTROLS = Object.freeze(${JSON.stringify(controls, null, 2)});\n\nexport const MOTION_INTENT_CATEGORIES = Object.freeze(${JSON.stringify(intentCategories, null, 2)});\n\n/** The default step of each intent family (a family with one step is its own default). */\nexport const MOTION_INTENT_DEFAULTS = Object.freeze(${JSON.stringify(intentDefaults, null, 2)});\n`],
]);

export async function buildMotionPolicy() {
  for (const [relative, content] of outputs) {
    const file = path.join(root, relative);
    const current = await readFile(file, "utf8").catch(() => "");
    if (current === content) continue;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  }
}

export async function main() {
  await buildMotionPolicy();
  console.log("Motion policy semantics and runtime values are synchronized.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
