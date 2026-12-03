import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = "src/foundations/semantics/surface/container-style.json";
export const containerStyleTokens = JSON.parse(await readFile(path.join(root, source), "utf8"));
const values = Object.keys(containerStyleTokens.styles);
if (!values.includes(containerStyleTokens.default) || values.length !== 6) {
  throw new Error("Container style must have six treatments and a supported default.");
}
// An owner lists one set, never the whole vocabulary: a sheet that must stay
// opaque takes the plain set, a panel that may sit on the surface behind it
// takes the transparent set, and a card or a note that sits in the
// flow takes the filled set.
const sets = Object.entries(containerStyleTokens.sets ?? {});
if (!sets.length) throw new Error("Container style needs at least one owner set.");
for (const [name, members] of sets) {
  if (!/^[a-z]+$/.test(name) || !Array.isArray(members) || !members.includes(containerStyleTokens.default) || members.some((member) => !values.includes(member))) {
    throw new Error(`Invalid container style set: ${name}`);
  }
}
for (const value of values) {
  if (typeof containerStyleTokens.notes?.[value] !== "string") throw new Error(`Container style needs a note for: ${value}`);
}
for (const [name, treatment] of Object.entries(containerStyleTokens.styles)) {
  if (!/^[a-z]+(-[a-z]+)*$/.test(name) || typeof treatment.border !== "string" || typeof treatment.shadow !== "string") {
    throw new Error(`Invalid container style: ${name}`);
  }
}

async function semanticDeclarations(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const sources = await Promise.all(entries.map(async (entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return semanticDeclarations(file);
    if (!entry.name.endsWith(".scss") || entry.name === "_container-style.scss") return "";
    return readFile(file, "utf8");
  }));
  return sources.join("\n");
}
const semanticSource = await semanticDeclarations(path.join(root, "src/foundations/semantics"));
const semanticNames = new Set([...semanticSource.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]));
for (const treatment of Object.values(containerStyleTokens.styles)) {
  for (const value of Object.values(treatment)) {
    for (const [, token] of value.matchAll(/var\((--[\w-]+)/g)) {
      if (!semanticNames.has(token)) throw new Error(`Unknown semantic token in container style: ${token}`);
    }
  }
}

const capabilityOf = (members) => ({
  source: "src/capabilities/surface/container-style/_index.scss",
  tokenSource: source,
  attribute: "data-container-surface",
  values: members,
  default: containerStyleTokens.default,
  tokens: Object.fromEntries(members.map((value) => [value, Object.keys(containerStyleTokens.styles[value]).map((property) => `--container-${value}-${property}`)])),
});
const sentence = (members) => {
  const notes = members.map((value) => containerStyleTokens.notes[value]);
  return `Shared container surface: ${notes.slice(0, -1).join(", ")}, and ${notes.at(-1)}. Placement and item styling are independent.`;
};
const setExports = sets.map(([name, members]) => {
  const NAME = name.toUpperCase();
  return `export const CONTAINER_STYLE_${NAME}_VALUES = ${JSON.stringify(members)} as const;\nexport const CONTAINER_STYLE_${NAME}_CAPABILITY = ${JSON.stringify(capabilityOf(members), null, 2)};\nexport const CONTAINER_STYLE_${NAME}_PROP = {\n  name: "surface",\n  attribute: "surface",\n  type: [...CONTAINER_STYLE_${NAME}_VALUES],\n  default: CONTAINER_STYLE_DEFAULT,\n  description: ${JSON.stringify(sentence(members))},\n};\n`;
}).join("");
const scssSets = `$sets: (\n${sets.map(([name, members]) => `  "${name}": (${members.map((v) => `"${v}"`).join(", ")}),`).join("\n")}\n);`;

const header = `// AUTO-GENERATED from ${source}. Do not edit.\n`;
const outputs = new Map([
  ["catalog/assets/js/container-style-values.js", `${header}\nexport const CONTAINER_STYLE_VALUES = Object.freeze(${JSON.stringify(values)});\nexport const CONTAINER_STYLE_DEFAULT = ${JSON.stringify(containerStyleTokens.default)};\n`],
  ["src/foundations/semantics/surface/_container-style.scss", `${header}\n$values: ${values.map((v) => `"${v}"`).join(", ")};\n$default: "${containerStyleTokens.default}";\n${scssSets}\n\n:root {\n${Object.entries(containerStyleTokens.styles).flatMap(([name, treatment]) => Object.entries(treatment).map(([property, value]) => `  --container-${name}-${property}: ${value};`)).join("\n")}\n}\n`],
  ["src/capabilities/surface/container-style/values.ts", `${header}\nexport const CONTAINER_STYLE_VALUES = ${JSON.stringify(values)} as const;\nexport type ContainerStyle = (typeof CONTAINER_STYLE_VALUES)[number];\nexport const CONTAINER_STYLE_DEFAULT: ContainerStyle = ${JSON.stringify(containerStyleTokens.default)};\n${setExports}`],
]);

export async function buildContainerStyle() {
  for (const [relative, content] of outputs) {
    const file = path.join(root, relative);
    const current = await readFile(file, "utf8").catch(() => "");
    if (current === content) continue;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  }
}

export async function main() {
  await buildContainerStyle();
  console.log("Container style tokens and API values are synchronized.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
