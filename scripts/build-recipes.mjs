#!/usr/bin/env node

import { promises as fs } from "node:fs";
import { spawn as spawnProcess } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { resolveSizeRelationCompositions } from "../src/capabilities/text-composition-size.mjs";
import { ASYNC_STATE_VALUES, REQUEST_STATE_VALUES } from "../src/capabilities/async-state.mjs";
import { loadSharedRecipeLiteralBindings } from "./lib/recipe-literal-sources.mjs";
import { derivePatternInterfaceRecipe } from "./lib/pattern-interface.mjs";
import { buildContainerStyle } from "./build-container-style.mjs";
import { createComponentReconciliation, validateAuthoredComponentReconciliation, validateReconciliation } from "./lib/reconciliation.mjs";
import {
  auditRecipeSizeRelations,
  semanticTokenSet,
  typographyStyleSet,
} from "./audit-size-relations.mjs";
import {
  propDefinitions,
  genericMarkup,
  kebabAttrName,
  pascalCaseFromKebab,
  writeText,
} from "./lib/recipe-shared.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);
await buildContainerStyle();
const sharedRecipeBindings = await loadSharedRecipeLiteralBindings(collectLiteralBindings);

async function runCatalogIndexGenerator(script) {
  const args = [script];
  await new Promise((resolve, reject) => {
    const child = spawnProcess(process.execPath, args, {
      cwd: repoRoot,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(
        new Error(
          `${script} failed${
            signal ? ` with signal ${signal}` : ` with exit code ${code}`
          }`
        )
      );
    });
  });
}

// Recipe variants feed the playground legend notes. Refresh that aggregate
// consumer as part of the recipe build so a renamed
// or added axis cannot leave a locally successful component build with stale
// or empty catalog metadata.

async function syncRecipeCatalogIndexes() {
  await runCatalogIndexGenerator("scripts/generate-variant-notes.mjs");
}

// axis-naming checks. defineRecipe carries the same logic at runtime,
// but this build script extracts recipes via AST without calling defineRecipe.
// Phase-in: warn-only by default, throw with NANAOS_RECIPE_STRICT=1.
const AXIS_KEY_CAMEL_RE = /^[a-z][a-zA-Z0-9]*$/;
const AXIS_BOOLEAN_PAIRS = [new Set(["true", "false"]), new Set(["on", "off"])];

function isBooleanAxisValues(values) {
  if (!Array.isArray(values) || values.length !== 2) return false;
  const set = new Set(values);
  return AXIS_BOOLEAN_PAIRS.some((pair) => {
    if (pair.size !== set.size) return false;
    for (const v of pair) if (!set.has(v)) return false;
    return true;
  });
}

// The shared async states (default | loading | success) keep "default" as a
// state value, and so do the request states that add error. Only an axis that lists exactly one of
// those vocabularies is exempt from R2.
function isAsyncStateAxisValues(values) {
  return (
    Array.isArray(values) &&
    [ASYNC_STATE_VALUES, REQUEST_STATE_VALUES].some((vocabulary) =>
      values.length === vocabulary.length &&
      vocabulary.every((value) => values.includes(value)))
  );
}

function reportAxisNamingViolations(recipe) {
  const variants = recipe?.variants ?? {};
  const issues = [];
  for (const [axis, values] of Object.entries(variants)) {
    if (!AXIS_KEY_CAMEL_RE.test(axis)) {
      issues.push(`R1 axis "${axis}" is not camelCase`);
    }
    if (Array.isArray(values) && values.includes("default") && !isAsyncStateAxisValues(values)) {
      issues.push(`R2 axis "${axis}" lists "default" as a value`);
    }
    if (isBooleanAxisValues(values)) {
      issues.push(`R3 axis "${axis}" is boolean (${values.join("|")})`);
    }
  }
  if (issues.length === 0) return;
  const header = `[build-recipes] ${
    recipe.slug
  }: axis-naming violations:\n - ${issues.join("\n - ")}`;
  if (process.env.NANAOS_RECIPE_STRICT === "1") {
    throw new Error(header);
  }
  console.warn(header);
}

async function collectRecipeFiles(dir) {
  if (!dir) {
    return (await Promise.all(["src/components", "src/patterns"].map(source => collectRecipeFiles(r(source))))).flat().sort();
  }
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectRecipeFiles(file)));
      continue;
    }
    if (entry.name.endsWith(".recipe.ts")) {
      files.push(path.relative(repoRoot, file));
    }
  }
  return files.sort();
}

function readLiteral(node, bindings = new Map()) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isTemplateExpression(node)) {
    let out = node.head.text;
    for (const span of node.templateSpans) {
      const value = readLiteral(span.expression, bindings);
      if (typeof value !== "string" && typeof value !== "number") {
        throw new Error(
          "Recipe metadata template expressions must interpolate strings or numbers."
        );
      }
      out += `${value}${span.literal.text}`;
    }
    return out;
  }
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand)) {
    if (node.operator === ts.SyntaxKind.MinusToken)
      return -Number(node.operand.text);
    if (node.operator === ts.SyntaxKind.PlusToken)
      return Number(node.operand.text);
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isAsExpression(node)) {
    return readLiteral(node.expression, bindings);
  }
  if (ts.isArrayLiteralExpression(node)) {
    const out = [];
    for (const element of node.elements) {
      if (ts.isSpreadElement(element)) {
        const spreadValue = readLiteral(element.expression, bindings);
        if (!Array.isArray(spreadValue)) {
          throw new Error(
            "Recipe metadata array spread must reference an array literal."
          );
        }
        out.push(...spreadValue);
        continue;
      }
      out.push(readLiteral(element, bindings));
    }
    return out;
  }
  if (ts.isObjectLiteralExpression(node)) {
    const out = {};
    for (const prop of node.properties) {
      if (!ts.isPropertyAssignment(prop)) continue;
      const name = propertyName(prop.name);
      out[name] = readLiteral(prop.initializer, bindings);
    }
    return out;
  }
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    const left = readLiteral(node.left, bindings);
    const right = readLiteral(node.right, bindings);
    if (typeof left === "string" && typeof right === "string")
      return left + right;
    if (typeof left === "number" && typeof right === "number")
      return left + right;
    throw new Error(
      "Recipe metadata string concatenation must join matching literal types."
    );
  }
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
    const helper = node.expression.text;
    if (
      (helper === "defineAnatomyParts" ||
        helper === "defineAnatomyExamples" ||
        helper === "defineSizeValues" ||
        helper === "defineSurfaceValues" ||
        helper === "defineSizeRelations") &&
      node.arguments.length === 1
    ) {
      return readLiteral(node.arguments[0], bindings);
    }
  }
  if (ts.isIdentifier(node)) {
    if (bindings.has(node.text)) return bindings.get(node.text);
    throw new Error(
      `Recipe metadata must be literal. Found identifier: ${node.text}`
    );
  }
  throw new Error(
    `Unsupported recipe metadata syntax: ${ts.SyntaxKind[node.kind]}`
  );
}

function collectLiteralBindings(sourceFile, inherited = []) {
  const bindings = new Map(inherited);

  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    if (
      (ts.getCombinedNodeFlags(statement.declarationList) &
        ts.NodeFlags.Const) ===
      0
    )
      continue;

    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || !declaration.initializer)
        continue;

      try {
        bindings.set(
          declaration.name.text,
          readLiteral(declaration.initializer, bindings)
        );
      } catch {
        // Non-literal constants are allowed outside recipe metadata.
      }
    }
  }

  return bindings;
}

function propertyName(name) {
  if (
    ts.isIdentifier(name) ||
    ts.isStringLiteral(name) ||
    ts.isNumericLiteral(name)
  ) {
    return name.text;
  }
  throw new Error(
    `Unsupported recipe property name: ${ts.SyntaxKind[name.kind]}`
  );
}

function collectPropAttributeMap(source) {
  const attributes = new Map();
  const re =
    /@(?:Prop|property)\(\s*\{([\s\S]*?)\}\s*\)\s*(?:public\s+|private\s+|protected\s+|readonly\s+|declare\s+)*([A-Za-z_$][\w$]*)/g;
  for (const match of source.matchAll(re)) {
    const [, options, propName] = match;
    const attribute = options.match(/\battribute\s*:\s*["']([^"']+)["']/);
    if (attribute) attributes.set(propName, attribute[1]);
  }
  return attributes;
}

export async function extractRecipe(file) {
  const abs = r(file);
  const source = await fs.readFile(abs, "utf8");
  const sourceFile = ts.createSourceFile(
    abs,
    source,
    ts.ScriptTarget.Latest,
    true
  );
  const literalBindings = collectLiteralBindings(sourceFile, sharedRecipeBindings);
  let recipe = null;

  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text.endsWith("Recipe") &&
      node.initializer &&
      ts.isCallExpression(node.initializer)
    ) {
      const [arg] = node.initializer.arguments;
      if (arg && ts.isObjectLiteralExpression(arg)) {
        recipe = readLiteral(arg, literalBindings);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  if (!recipe) throw new Error(`No literal recipe export found in ${file}`);
  if (recipe.owner === "pattern") {
    if (!recipe.guideSource?.startsWith("src/patterns/")) {
      throw new Error(`${file}: pattern interfaces require an authored guideSource.`);
    }
    recipe = derivePatternInterfaceRecipe(recipe, JSON.parse(await fs.readFile(r(recipe.guideSource), "utf8")));
  }
  Object.defineProperty(recipe, "__propAttributes", {
    value: collectPropAttributeMap(source),
    enumerable: false,
  });
  // The element class extends NanaosElement or PatternHost.
  const componentClass = sourceFile.statements.find(node => ts.isClassDeclaration(node) &&
    node.heritageClauses?.some(clause => clause.types.some(type => ["NanaosElement", "PatternHost"].includes(type.expression.getText(sourceFile)))));
  if (componentClass?.name) Object.defineProperty(recipe, "__elementClassName", {
    value: componentClass.name.text,
    enumerable: false,
  });
  return recipe;
}

/**
 * Validate AST-extracted Size Relations before any recipe artifact is emitted.
 *
 * The standalone recipe builder cannot import the TypeScript runtime helper
 * directly, so it reuses the audit's JavaScript validation path. Keeping this
 * at the extraction boundary makes recipe, preview, and index builds fail
 * before they can write a partial set of generated artifacts.
 */
export async function validateExtractedSizeRelations(
  recipes,
  { semanticTokens, typographyStyles } = {},
) {
  const tokenSet = semanticTokens ?? (await semanticTokenSet());
  const styleSet = typographyStyles ?? (await typographyStyleSet());
  const recipeMap = new Map(
    recipes
      .filter((recipe) => recipe?.slug)
      .map((recipe) => [recipe.slug, recipe]),
  );
  const violations = [];

  for (const recipe of recipes) {
    if (recipe?.sizeRelations === undefined) continue;
    const result = auditRecipeSizeRelations(recipe, {
      semanticTokens: tokenSet,
      typographyStyles: styleSet,
      recipes: recipeMap,
    });
    violations.push(
      ...result.issues.map(
        (issue) => `${recipe.source ?? recipe.slug}: ${issue}`,
      ),
    );
  }

  if (violations.length > 0) {
    throw new Error(
      `[build-recipes] Size Relations validation failed:\n  - ${violations.join(
        "\n  - ",
      )}`,
    );
  }
}

export function validateExtractedAxisVisibility(recipes) {
  const violations = [];

  for (const recipe of recipes) {
    const rules = recipe?.axisVisibleWhen;
    if (rules === undefined) continue;
    if (!rules || Array.isArray(rules) || typeof rules !== "object") {
      violations.push(
        `${recipe.source ?? recipe.slug}: axisVisibleWhen must be an object`,
      );
      continue;
    }

    for (const [dependentAxis, condition] of Object.entries(rules)) {
      const isBooleanProp = recipe.props?.some(prop => prop.name === dependentAxis && prop.type === "boolean");
      if (!Array.isArray(recipe.variants?.[dependentAxis]) && !isBooleanProp) {
        violations.push(
          `${recipe.source ?? recipe.slug}: axisVisibleWhen targets unknown variant axis "${dependentAxis}"`,
        );
        continue;
      }
      if (
        !condition ||
        Array.isArray(condition) ||
        typeof condition !== "object" ||
        typeof condition.axis !== "string" ||
        !condition.axis ||
        !Array.isArray(condition.values) ||
        condition.values.length === 0 ||
        condition.values.some((value) => typeof value !== "string" || !value)
      ) {
        violations.push(
          `${recipe.source ?? recipe.slug}: axisVisibleWhen.${dependentAxis} requires a controlling axis and at least one string value`,
        );
        continue;
      }
      if (condition.axis === dependentAxis) {
        violations.push(
          `${recipe.source ?? recipe.slug}: axisVisibleWhen.${dependentAxis} cannot depend on itself`,
        );
        continue;
      }
      if (new Set(condition.values).size !== condition.values.length) {
        violations.push(
          `${recipe.source ?? recipe.slug}: axisVisibleWhen.${dependentAxis} contains duplicate values`,
        );
        continue;
      }
      const controllingValues = recipe.variants?.[condition.axis];
      if (!Array.isArray(controllingValues)) {
        violations.push(
          `${recipe.source ?? recipe.slug}: axisVisibleWhen.${dependentAxis} references unknown variant axis "${condition.axis}"`,
        );
        continue;
      }
      const unsupportedValues = condition.values.filter(
        (value) => !controllingValues.includes(value),
      );
      if (unsupportedValues.length > 0) {
        violations.push(
          `${recipe.source ?? recipe.slug}: axisVisibleWhen.${dependentAxis} lists values outside ${condition.axis}: ${unsupportedValues.join(", ")}`,
        );
      }
    }
  }

  if (violations.length > 0) {
    throw new Error(
      `[build-recipes] Axis visibility validation failed:\n  - ${violations.join(
        "\n  - ",
      )}`,
    );
  }
}

function componentName(recipe) {
  // The catalog label may change without renaming the published React export.
  if (recipe.slug === "field-set") return "FieldSet";
  return recipe.name.replace(/[^A-Za-z0-9]/g, "");
}

function elementClassName(recipe) {
  return recipe.__elementClassName ?? `N${componentName(recipe)}`;
}

function typeName(recipe, prop) {
  if (prop.typeName) return prop.typeName;
  return `${componentName(
    recipe
  )}${prop.name[0].toUpperCase()}${prop.name.slice(1)}`;
}

function propType(prop, recipe) {
  if (Array.isArray(prop.type)) return typeName(recipe, prop);
  if (prop.type === "function") return "(...args: any[]) => unknown";
  return prop.type;
}

function exportedPackageTypes(recipe) {
  return Array.isArray(recipe.packageTypes) ? recipe.packageTypes : [];
}

function propTypeExport(recipe, prop, options = {}) {
  if (!Array.isArray(prop.type)) return "";
  if (
    options.skipPackageTypes &&
    exportedPackageTypes(recipe).includes(typeName(recipe, prop))
  )
    return "";
  return `export type ${typeName(recipe, prop)} = ${prop.type
    .map((value) => `"${value}"`)
    .join(" | ")};`;
}

function exportedPropTypeNames(recipe) {
  return propDefinitions(recipe)
    .filter((prop) => Array.isArray(prop.type))
    .map((prop) => typeName(recipe, prop));
}

function propDefault(prop) {
  if (typeof prop.default === "boolean") return String(prop.default);
  return JSON.stringify(prop.default);
}

function componentFileName(recipe) {
  return recipe.slug;
}

function webComponentFileName(recipe) {
  return recipe.tag;
}

function materializeSizeRelations(recipe) {
  const metadata = recipe.sizeRelations;
  if (!metadata?.compositions) return metadata;
  return {
    ...metadata,
    resolvedCompositions: resolveSizeRelationCompositions(metadata, recipe.variants[metadata.axis].map(String)),
  };
}

function variantSummary(recipe) {
  return recipe.variants ?? {};
}

const A11Y_RENAMED_KEYS = new Set([
  "ariaRequirements",
  "minTargetSize",
  "requiresFocusVisible",
  "keyboard",
]);

function buildAccessibilityContract(recipe) {
  const a11y = recipe.accessibility ?? {};
  const out = {
    "aria-requirements": a11y.ariaRequirements ?? [],
  };
  if (a11y.minTargetSize) {
    out["min-target-size"] = a11y.minTargetSize;
  }
  if (a11y.requiresFocusVisible !== undefined) {
    out["requires-focus-visible"] = a11y.requiresFocusVisible;
  }
  if (a11y.keyboard && Object.keys(a11y.keyboard).length > 0) {
    out.keyboard = a11y.keyboard;
  }
  for (const [key, value] of Object.entries(a11y)) {
    if (A11Y_RENAMED_KEYS.has(key)) continue;
    if (value === undefined) continue;
    out[key] = value;
  }
  return out;
}

function buildContract(recipe) {
  const contract = {
    _generated: `Generated from ${recipe.source}. Do not edit by hand.`,
    ...(recipe.owner === "pattern" ? { owner: "pattern", source: recipe.source } : {}),
    name: recipe.name,
    tag: recipe.tag,
    description: recipe.description,
    version: recipe.version,
    props: propDefinitions(recipe).map((prop) => ({
      name: prop.name,
      attribute:
        recipe.owner === "pattern" && prop.binding === "runtime" ? null :
          prop.attribute || recipe.__propAttributes?.get(prop.name) || kebabAttrName(prop.name),
      ...(recipe.owner === "pattern" && prop.binding ? { binding: prop.binding } : {}),
      type: prop.type,
      default: prop.default,
      ...(prop.description ? { description: prop.description } : {}),
    })),
    slots: Object.fromEntries(
      recipe.slots.map((slot) => [slot.name, slot.description])
    ),
    tokens: recipe.tokens,
    states: recipe.states,
    variants: variantSummary(recipe),
    defaults: recipe.defaults,
    capabilities: recipe.capabilities,
    examples: Object.fromEntries(
      recipe.examples.map((example) => [
        example.id,
        {
          title: example.title,
          html: genericMarkup(example),
          webComponentHtml: genericMarkup(example, { customElement: true }),
        },
      ])
    ),
    accessibility: buildAccessibilityContract(recipe),
    constraints: recipe.constraints,
  };
  if (recipe.contentSlots) contract.contentSlots = recipe.contentSlots;
  if (recipe.playgroundSlots) contract.playgroundSlots = recipe.playgroundSlots;
  if (
    recipe.sizeRelations &&
    typeof recipe.sizeRelations === "object" &&
    Object.keys(recipe.sizeRelations).length > 0
  ) {
    contract.sizeRelations = materializeSizeRelations(recipe);
  }
  if (recipe.semantics && Object.keys(recipe.semantics).length > 0) {
    contract.semantics = recipe.semantics;
  }
  if (recipe.runtime && Object.keys(recipe.runtime).length > 0) {
    contract.runtime = recipe.runtime;
  }
  // Neutral event metadata: surface each @Event's kebab name, detail
  // shape, optional React prop override, and description so events are
  // discoverable to agents/codegen straight from contracts/components.json.
  if (Array.isArray(recipe.events) && recipe.events.length > 0) {
    contract.events = recipe.events;
  }
  for (const block of [
    "externalSource",
    "supportedTokenMap",
    "distribution",
    "markup",
    "categories",
  ]) {
    if (
      recipe[block] &&
      typeof recipe[block] === "object" &&
      Object.keys(recipe[block]).length > 0
    ) {
      contract[block] = recipe[block];
    }
  }
  // Consumer reconciliation: structural fields derive from this
  // contract; the recipe authors lookalike signals and semantic additions.
  contract.reconciliation = createComponentReconciliation(recipe, contract);
  validateReconciliation(contract.reconciliation, `${recipe.slug}.reconciliation`);
  return contract;
}

async function writeJson(file, value) {
  await writeText(file, `${JSON.stringify(value, null, 2)}\n`, { atomicJson: true });
}

async function readJsonOrNull(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
}

async function removeIfGeneratedFrom(file, source) {
  let current = "";
  try {
    current = await fs.readFile(file, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }

  if (
    !current.includes(`AUTO-GENERATED from ${source}`) &&
    !current.includes(`Generated from ${source}. Do not edit by hand.`)
  ) {
    console.error(
      `[build-recipes] preserved authored ${path.relative(repoRoot, file)}`
    );
    return false;
  }


  await fs.unlink(file);
  console.error(
    `[build-recipes] removed stale ${path.relative(repoRoot, file)}`
  );
  return true;
}

async function pruneStaleRecipeArtifacts(recipes) {
  const registryDir = r("generated/registry");
  const activeSlugs = new Set(recipes.map((recipe) => recipe.slug));
  const entries = await fs
    .readdir(registryDir, { withFileTypes: true })
    .catch(() => []);

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;

    const registryFile = path.join(registryDir, entry.name);
    const registry = await readJsonOrNull(registryFile);
    const slug = registry?.slug ?? path.basename(entry.name, ".json");
    const source = registry?.source;
    const generatedRecipeSource = `src/components/${slug}/${slug}.recipe.ts`;

    if (activeSlugs.has(slug) || source !== generatedRecipeSource) continue;

    const removedRegistry = await removeIfGeneratedFrom(registryFile, source);
    if (!removedRegistry) continue;

    const tag = registry?.tag ?? `n-${slug}`;
    const staleArtifacts = [
      r(`src/components/${slug}/${slug}.contract.json`),
      r(`catalog/components/${slug}.html`),
      r(`packages/react/${slug}.tsx`),
      r(`packages/react/${slug}.js`),
    ];

    for (const artifact of staleArtifacts) {
      await removeIfGeneratedFrom(artifact, source);
    }
  }
}

async function updateComponentsContract(recipe, contract) {
  const file = r("generated/contracts/components.json");
  const current = JSON.parse(await fs.readFile(file, "utf8"));
  current.components[recipe.slug] = {
    source: recipe.source,
    summary: recipe.summary,
    contract,
  };
  current._note =
    "Recipe-backed components are inlined here.";
  await writeJson(file, current);
}

async function pruneStaleRecipeContracts(recipes) {
  const file = r("generated/contracts/components.json");
  const current = JSON.parse(await fs.readFile(file, "utf8"));
  const activeSlugs = new Set(recipes.map((recipe) => recipe.slug));

  for (const [slug, entry] of Object.entries(current.components ?? {})) {
    const generatedRecipeSource = `src/components/${slug}/${slug}.recipe.ts`;
    // A component that became a pattern keeps its slug active while its old
    // recipe file is gone; an entry whose source no longer exists is stale.
    const sourceGone = String(entry?.source ?? "").endsWith(".recipe.ts")
      && !(await fs.access(r(entry.source)).then(() => true, () => false));
    if ((!activeSlugs.has(slug) && entry?.source === generatedRecipeSource) || sourceGone) {
      delete current.components[slug];
    }
  }

  current._note =
    "Recipe-backed components are inlined here.";
  await writeJson(file, current);
}

async function pruneComponentsContract(recipes) {
  const file = r("generated/contracts/components.json");
  const current = JSON.parse(await fs.readFile(file, "utf8"));
  const activeSlugs = new Set(recipes.map((recipe) => recipe.slug));

  for (const [slug, entry] of Object.entries(current.components ?? {})) {
    if (
      String(entry?.source ?? "").endsWith(".recipe.ts") &&
      !activeSlugs.has(slug)
    ) {
      delete current.components[slug];
    }
  }

  current._note =
    "Recipe-backed components are inlined here.";
  await writeJson(file, current);
}

// React event-handler prop name for a recipe event. Mechanical
// on<EventCamel> baseline (switch-change → onSwitchChange), overridable per
// event via `reactProp`.
function reactEventProp(event) {
  return event.reactProp || `on${pascalCaseFromKebab(event.name)}`;
}

function recipeEvents(recipe) {
  return Array.isArray(recipe.events) ? recipe.events : [];
}

// A structured prop (options, or any other Array<…> prop such as Combobox's
// selectedOptions) reaches the element as JSON text: the wrapper sets
// attributes before the element is defined, and an array would arrive as
// "[object Object]". Each one is serialized under serialized<PropName>.
function isStructuredProp(prop) {
  return prop.name === "options" || (typeof prop.type === "string" && prop.type.startsWith("Array<")) || isObjectProp(prop);
}

// An object prop (Popover's anchorRect: `{ x: number; … }`) takes the same
// path: a plain object or a DOMRect becomes JSON text, a string passes through.
function isObjectProp(prop) {
  return typeof prop.type === "string" && prop.type.startsWith("{");
}

function serializedPropName(prop) {
  return `serialized${prop.name[0].toUpperCase()}${prop.name.slice(1)}`;
}

function structuredPropSerializers(props, indent) {
  return props
    .filter(isStructuredProp)
    .map((prop) => isObjectProp(prop)
      ? `const ${serializedPropName(prop)} = ${prop.name} !== null && typeof ${prop.name} === "object" ? JSON.stringify(${prop.name}) : ${prop.name};`
      : `const ${serializedPropName(prop)} = Array.isArray(${prop.name}) ? JSON.stringify(${prop.name}) : ${prop.name};`)
    .join(`\n${indent}`);
}

function reactElementPropEntry(recipe, prop) {
  // The wrapper names the attribute the element observes. NanaosElement
  // derives a property's attribute as its kebab-case name unless the recipe
  // declares one, so a multi-word prop without a declaration (Card Grid's
  // gridTemplateColumns) must reach the element as grid-template-columns:
  // React renders a camelCase name as an attribute on the server and before
  // the element is defined, where the parser lowercases it and nothing reads it.
  const attribute =
    prop.attribute || recipe.__propAttributes?.get(prop.name) || kebabAttrName(prop.name);
  const source = isStructuredProp(prop) ? serializedPropName(prop) : prop.name;
  // React drops a prop whose value is `false` when it takes the attribute path,
  // and it always takes that path on first render because the adapter defines
  // the custom element in an effect — so the element has no properties yet. A
  // dropped attribute leaves the element on its declared default, which makes every
  // boolean prop defaulting to `true` impossible to turn off from React.
  // Forward the string instead: the element reads "false" as false through both
  // the attribute and the property path, so this is correct whichever React
  // picks on any later render. NanaosElement owns that guarantee for Lit
  // elements: its Boolean converter covers the attribute and its Boolean
  // property setter covers the property, which React uses once the element is
  // defined. Without the setter, a Dialog closed through React reopened.
  const value =
    prop.type === "boolean" ? `${source} === false ? "false" : ${source}` : source;
  if (attribute === prop.name && /^[A-Za-z_$][\w$]*$/.test(prop.name))
    return value === prop.name ? prop.name : `${prop.name}: ${value}`;
  return `${JSON.stringify(attribute)}: ${value}`;
}

// Every adapter host carries defer-hydration until useElementHost removes it,
// once React has claimed the host, so the element never renders over markup
// React is still hydrating.
function reactElementProps(recipe, props) {
  return [
    "...props",
    "ref",
    '"defer-hydration": ""',
    ...props.map((prop) => reactElementPropEntry(recipe, prop)),
  ].join(", ");
}

// The one runtime the adapters share. It composes the forwarded ref, defines
// the tag, and removes defer-hydration from this host in a layout effect: in
// the commit that hydrates the host, or that mounts it on the client, before
// the browser paints it.
function buildReactElementHost(typed) {
  return `"use client";

// AUTO-GENERATED by scripts/build-recipes.mjs. Do not edit by hand.
import * as React from "react";

// The server runs no layout effects, and React 18 warns when one is declared there.
export const useHostLayoutEffect = typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;

export function useElementHost(define${typed ? ": () => void" : ""}, forwardedRef${typed ? ": React.ForwardedRef<HTMLElement>" : ""}) {
  const host = React.useRef${typed ? "<HTMLElement | null>" : ""}(null);
  const ref = React.useCallback((node${typed ? ": HTMLElement | null" : ""}) => {
    host.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);
  useHostLayoutEffect(() => {
    define();
    host.current?.removeAttribute("defer-hydration");
  }, []);
  return { host, ref };
}
`;
}

function patternObjectProps(recipe) {
  return propDefinitions(recipe).filter(prop => !Array.isArray(prop.type) && !["string", "number", "boolean"].includes(prop.type));
}

let runtimeTypeGlobals;
function needsHostRuntimeType(type, knownNames) {
  const source = ts.createSourceFile("runtime-prop.ts", `type RuntimeProp = ${type};`, ts.ScriptTarget.Latest, true);
  const references = [];
  const localNames = new Set(knownNames);
  const visit = node => {
    if (ts.isTypeParameterDeclaration(node)) localNames.add(node.name.text);
    if (ts.isTypeReferenceNode(node) || ts.isTypeQueryNode(node)) {
      let name = ts.isTypeReferenceNode(node) ? node.typeName : node.exprName;
      while (ts.isQualifiedName(name)) name = name.left;
      if (ts.isIdentifier(name)) references.push(name.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!references.length) return false;
  if (!runtimeTypeGlobals) {
    const options = { target: ts.ScriptTarget.ES2022, types: [] };
    runtimeTypeGlobals = ts.createProgram([ts.getDefaultLibFilePath(options)], options).getTypeChecker();
  }
  return references.some(name => !localNames.has(name)
    && !runtimeTypeGlobals.resolveName(name, undefined, ts.SymbolFlags.Type | ts.SymbolFlags.Namespace | ts.SymbolFlags.Value, false));
}

// Rich pattern data and callbacks must cross React's property boundary after
// registration. Sending these through attributes loses objects in React 18 and
// during hydration, before the custom element has been upgraded. The loop that
// assigns them names its entry `entry`, apart from the props: a host may have
// a prop called `value` (Condition Builder).
function buildPatternReactAdapter(recipe, typed) {
  const name = componentName(recipe);
  const props = propDefinitions(recipe);
  const objects = patternObjectProps(recipe);
  const objectNames = new Set(objects.map(prop => prop.name));
  const scalars = props.filter(prop => !objectNames.has(prop.name));
  const names = props.map(prop => prop.name).join(", ");
  // Preserve standalone public types; only pattern-owned names absent from
  // this adapter's scope need the public host declaration to resolve them.
  const knownTypes = ["React", ...exportedPropTypeNames(recipe)];
  const reactPropType = prop => prop.binding === "runtime" && needsHostRuntimeType(propType(prop, recipe), knownTypes)
    ? `import("../web-components/${webComponentFileName(recipe)}.js").${elementClassName(recipe)}[${JSON.stringify(prop.name)}]`
    : propType(prop, recipe);
  const declaration = typed ? `${props.map(prop => propTypeExport(recipe, prop)).filter(Boolean).join("\n")}\nexport type ${name}Props = Omit<React.HTMLAttributes<HTMLElement>, ${props.map(prop => JSON.stringify(prop.name)).join(" | ")}> & {\n${props.map(prop => `  ${prop.name}?: ${reactPropType(prop)};`).join("\n")}\n};\n` : "";
  return `"use client";
// AUTO-GENERATED from ${recipe.source}. Do not edit by hand.
import * as React from "react";
import { defineCustomElement } from "../web-components/${webComponentFileName(recipe)}.js";
import { useElementHost, useHostLayoutEffect } from "./element-host.js";
${declaration}
export const ${name} = React.forwardRef${typed ? `<HTMLElement, ${name}Props>` : ""}(
  ({ ${names}, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElement, forwardedRef);
    const assigned = React.useRef(new Set${typed ? "<string>" : ""}());
    // A layout effect in the same commit as the release, so the first render
    // already has this data.
    useHostLayoutEffect(() => {
      const node = host.current${typed ? " as (HTMLElement & Record<string, unknown>) | null" : ""};
      if (!node) return;
      for (const [key, entry] of Object.entries({ ${objects.map(prop => prop.name).join(", ")} })) {
        if (entry !== undefined || assigned.current.has(key)) node[key] = entry;
        if (entry === undefined) assigned.current.delete(key); else assigned.current.add(key);
      }
    }, [${objects.map(prop => prop.name).join(", ")}]);
    return React.createElement("${recipe.tag}", { ${reactElementProps(recipe, scalars)} }, children);
  },
);
${name}.displayName = "${name}";
`;
}

function buildReactTsx(recipe) {
  if (recipe.owner === "pattern" && patternObjectProps(recipe).length) return buildPatternReactAdapter(recipe, true);
  const name = componentName(recipe);
  const props = propDefinitions(recipe);
  const customElement = elementClassName(recipe);
  const defineName = `defineCustomElement${customElement}`;
  const events = recipeEvents(recipe);
  const hasStructuredOptions = props.some(isStructuredProp);
  const structuredSerializers = structuredPropSerializers(props, "    ");
  const propTypes = props
    .map((prop) => propTypeExport(recipe, prop))
    .filter(Boolean)
    .join("\n");
  const propShape = props
    .map((prop) => `  ${prop.name}?: ${propType(prop, recipe)};`)
    .join("\n");
  const eventShape = events
    .map(
      (event) =>
        `  ${reactEventProp(event)}?: (event: CustomEvent<${
          event.detail
        }>) => void;`
    )
    .join("\n");
  const shape = [propShape, eventShape].filter(Boolean).join("\n");
  const defaults = props
    // The Web Component is the executable owner of defaults. Leaving omitted
    // React props undefined prevents adapters from pinning defaults onto the
    // host.
    .map((prop) => prop.name)
    .join(", ");

  const header = `"use client";

// AUTO-GENERATED from ${recipe.source}. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as ${defineName} } from "../web-components/${webComponentFileName(
    recipe
  )}.js";
import { useElementHost } from "./element-host.js";

${propTypes}

export type ${name}Props = React.HTMLAttributes<HTMLElement> & {
${shape}
};
`;

  const propObject = reactElementProps(recipe, props);
  if (events.length === 0) {
    if (hasStructuredOptions) {
      return `${header}
export const ${name} = React.forwardRef<HTMLElement, ${name}Props>(
  ({ ${defaults}${defaults ? ", " : ""}children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(${defineName}, forwardedRef);
    ${structuredSerializers}
    return React.createElement("${recipe.tag}", { ${propObject} }, children);
  },
);

${name}.displayName = "${name}";
`;
    }
    return `${header}
export const ${name} = React.forwardRef<HTMLElement, ${name}Props>(
  ({ ${defaults}${defaults ? ", " : ""}children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(${defineName}, forwardedRef);
    return React.createElement("${recipe.tag}", { ${propObject} }, children);
  },
);

${name}.displayName = "${name}";
`;
  }

  const eventDestructure = events
    .map((event) => reactEventProp(event))
    .join(", ");
  const bindings = events
    .map(
      (event) =>
        `      if (${reactEventProp(event)}) {
        const handler = ${reactEventProp(event)} as EventListener;
        node.addEventListener("${event.name}", handler);
        cleanups.push(() => node.removeEventListener("${event.name}", handler));
      }`
    )
    .join("\n");
  const deps = events.map((event) => reactEventProp(event)).join(", ");

  return `${header}
export const ${name} = React.forwardRef<HTMLElement, ${name}Props>(
  ({ ${defaults}${
    defaults ? ", " : ""
  }${eventDestructure}, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(${defineName}, forwardedRef);
    ${hasStructuredOptions ? `${structuredSerializers}\n    ` : ""}React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
${bindings}
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [${deps}]);
    return React.createElement("${recipe.tag}", { ${propObject} }, children);
  },
);

${name}.displayName = "${name}";
`;
}

function buildReactJs(recipe) {
  if (recipe.owner === "pattern" && patternObjectProps(recipe).length) return buildPatternReactAdapter(recipe, false);
  const name = componentName(recipe);
  const customElement = elementClassName(recipe);
  const defineName = `defineCustomElement${customElement}`;
  const props = propDefinitions(recipe);
  const events = recipeEvents(recipe);
  const hasStructuredOptions = props.some(isStructuredProp);
  const structuredSerializers = structuredPropSerializers(props, "    ");
  const defaults = props
    // Keep the JS adapter behavior identical to the TSX source: omitted props
    // stay omitted and the registered Web Component applies its own defaults.
    .map((prop) => prop.name)
    .join(", ");

  const header = `"use client";

// AUTO-GENERATED from ${recipe.source}. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as ${defineName} } from "../web-components/${webComponentFileName(
    recipe
  )}.js";
import { useElementHost } from "./element-host.js";
`;

  const propObject = reactElementProps(recipe, props);
  if (events.length === 0) {
    if (hasStructuredOptions) {
      return `${header}
export const ${name} = React.forwardRef(
  ({ ${defaults}${defaults ? ", " : ""}children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(${defineName}, forwardedRef);
    ${structuredSerializers}
    return React.createElement("${recipe.tag}", { ${propObject} }, children);
  },
);

${name}.displayName = "${name}";
`;
    }
    return `${header}
export const ${name} = React.forwardRef(
  ({ ${defaults}${defaults ? ", " : ""}children, ...props }, forwardedRef) => {
    const { ref } = useElementHost(${defineName}, forwardedRef);
    return React.createElement("${recipe.tag}", { ${propObject} }, children);
  },
);

${name}.displayName = "${name}";
`;
  }

  const eventDestructure = events
    .map((event) => reactEventProp(event))
    .join(", ");
  const bindings = events
    .map(
      (event) =>
        `      if (${reactEventProp(event)}) {
        node.addEventListener("${event.name}", ${reactEventProp(event)});
        cleanups.push(() => node.removeEventListener("${
          event.name
        }", ${reactEventProp(event)}));
      }`
    )
    .join("\n");
  const deps = events.map((event) => reactEventProp(event)).join(", ");

  return `${header}
export const ${name} = React.forwardRef(
  ({ ${defaults}${
    defaults ? ", " : ""
  }${eventDestructure}, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(${defineName}, forwardedRef);
    ${hasStructuredOptions ? `${structuredSerializers}\n    ` : ""}React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups = [];
${bindings}
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [${deps}]);
    return React.createElement("${recipe.tag}", { ${propObject} }, children);
  },
);

${name}.displayName = "${name}";
`;
}

async function buildRecipe(recipe) {
  const contract = buildContract(recipe);
  if (recipe.owner === "pattern") {
    await writeJson(r(`src/patterns/${recipe.slug}/${recipe.slug}.contract.json`), contract);
    await writeJson(r(`generated/registry/${recipe.slug}.json`), {
      _generated: `Generated from ${recipe.source}. Do not edit by hand.`,
      ...recipe,
    });
    await writeText(r(`packages/react/${componentFileName(recipe)}.tsx`), buildReactTsx(recipe));
    await writeText(r(`packages/react/${componentFileName(recipe)}.js`), buildReactJs(recipe));
    return;
  }
  await writeJson(
    r(`src/components/${recipe.slug}/${recipe.slug}.contract.json`),
    contract
  );
  await writeJson(r(`generated/registry/${recipe.slug}.json`), {
    _generated: `Generated from ${recipe.source}. Do not edit by hand.`,
    ...recipe,
    ...(recipe.sizeRelations ? { sizeRelations: materializeSizeRelations(recipe) } : {}),
  });
  await updateComponentsContract(recipe, contract);
  // catalog/components/<slug>.html is written by scripts/build-catalog-pages.mjs
  // from the registry file above.
  await writeText(
    r(`packages/react/${componentFileName(recipe)}.tsx`),
    buildReactTsx(recipe)
  );
  await writeText(
    r(`packages/react/${componentFileName(recipe)}.js`),
    buildReactJs(recipe)
  );
}


function parseBuildOptions(argv) {
  const options = {
    indexesOnly: false,
    slug: "",
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--indexes-only") {
      options.indexesOnly = true;
      continue;
    }
    if (arg === "--slug") {
      options.slug = argv[index + 1] ?? "";
      index += 1;
      continue;
    }
    if (arg.startsWith("--slug=")) {
      options.slug = arg.slice("--slug=".length);
    }
  }
  return options;
}

// Catalog import contract (hydration-safe registration): the catalog bootstrap
// (`catalog/assets/js/catalog.js`) imports the generated `elements.js`
// registration manifest, which imports and invokes every per-component
// definition helper, so adding a new `*.recipe.ts` makes its custom element
// reachable with no manual edit.
async function buildPackageIndexes(recipes) {
  const sources = recipes.map((recipe) => recipe.source).join(", ");
  const reactTs = [
    `"use client";`,
    "",
    `// AUTO-GENERATED from ${sources}. Do not edit by hand.`,
    ...recipes.map((recipe) => {
      const name = componentName(recipe);
      const props = exportedPropTypeNames(recipe);
      return [
        `export { ${name} } from "./${componentFileName(recipe)}";`,
        `export type { ${name}Props${
          props.length ? `, ${props.join(", ")}` : ""
        } } from "./${componentFileName(recipe)}";`,
      ].join("\n");
    }),
    "",
  ].join("\n");
  const reactJs = [
    `"use client";`,
    "",
    `// AUTO-GENERATED from ${sources}. Do not edit by hand.`,
    ...recipes.map(
      (recipe) =>
        `export { ${componentName(recipe)} } from "./${componentFileName(
          recipe
        )}.js";`
    ),
    "",
  ].join("\n");
  // Explicit registration manifest. `index.js` only re-exports the element
  // classes, so importing it registers no custom element. The catalog needs a
  // manifest of pure side-effect definition helpers so every `n-*` tag is
  // registered from this one public entry. Individual modules remain inert
  // until their helper is called, which lets React wait until hydration has
  // claimed the server DOM.
  const elementsJs = [
    `// AUTO-GENERATED from ${sources}. Do not edit by hand.`,
    "// Explicit definitions for every recipe-backed custom element. Importing",
    "// this file (e.g. from the catalog bootstrap) registers every n-* tag.",
    "// focus-source: keyboard-only focus ring modality tracker — every page",
    "// that registers nanaOS elements also gets the html[data-focus-source]",
    "// attribute that rules/_focus-visible.rules.scss gates rings on.",
    'import "./focus-source.js";',
    ...recipes.map(
      (recipe) =>
        `import { defineCustomElement as define${elementClassName(recipe)} } from "./${webComponentFileName(recipe)}.js";`
    ),
    "",
    ...recipes.map((recipe) => `define${elementClassName(recipe)}();`),
    "",
  ].join("\n");
  const focusSourceJs = [
    "// AUTO-GENERATED from src/capabilities/interaction/focus-source.js. Do not edit by hand.",
    await fs.readFile(
      r("src/capabilities/interaction/focus-source.js"),
      "utf8"
    ),
  ].join("\n");
  await writeText(r("packages/react/index.ts"), reactTs);
  await writeText(r("packages/react/index.js"), reactJs);
  await writeText(r("packages/react/element-host.tsx"), buildReactElementHost(true));
  await writeText(r("packages/react/element-host.js"), buildReactElementHost(false));
  await writeText(r("packages/web-components/elements.js"), elementsJs);
  await writeText(
    r("packages/web-components/elements.d.ts"),
    `// AUTO-GENERATED from ${sources}. Do not edit by hand.\nexport {};\n`
  );
  await writeText(r("packages/web-components/focus-source.js"), focusSourceJs);
  await writeText(
    r("packages/web-components/focus-source.d.ts"),
    "// AUTO-GENERATED from src/capabilities/interaction/focus-source.js. Do not edit by hand.\nexport {};\n"
  );
  await buildTableColumnSizingModule(recipes);
  await buildToastApiModule(recipes);
}

async function buildTableColumnSizingModule(recipes) {
  if (!recipes.some((recipe) => recipe.slug === "table")) return;
  const sourcePath = "src/components/table/table-column-sizing.ts";
  const header = `// AUTO-GENERATED from ${sourcePath}. Do not edit by hand.`;
  const source = await fs.readFile(r(sourcePath), "utf8");
  const declarations = `${header}
export declare function refreshTableColumnSizing(relayout?: Element | boolean): void;
export declare function initTableColumnSizing(): void;
export declare function autoInitTableColumnSizing(): void;
`;
  await writeText(
    r("packages/web-components/table-column-sizing.js"),
    `${header}\n${source}`
  );
  await writeText(
    r("packages/web-components/table-column-sizing.d.ts"),
    declarations
  );
}

// Imperative toast() entry for the toast stack (same elements.js-style
// plain-module pattern). The toast store compiles into an unaddressable
// hashed chunk, so the public module routes through the exported NToast
// class statics to keep a single store instance.
async function buildToastApiModule(recipes) {
  if (!recipes.some((recipe) => recipe.slug === "toast")) return;
  const header =
    "// AUTO-GENERATED from src/components/toast/toast.recipe.ts. Do not edit by hand.";
  const storeTypeNames = [
    "ToastApi",
    "ToastButtonConfig",
    "ToastMessageTone",
    "ToastPosition",
    "ToastPromiseOptions",
    "ToastId",
    "ToastOptions",
    "ToastRecord",
    "ToastType",
  ].join(", ");
  const toastJs = [
    header,
    "// Imperative toast API for the n-toast stack. Importing this module",
    "// registers <n-toast>.",
    'import { NToast, defineCustomElement } from "./n-toast.js";',
    "defineCustomElement();",
    "export const toast = NToast.toast;",
    "",
  ].join("\n");
  const toastDts = [
    header,
    'export declare const toast: import("../../dist/types/components/toast/toast.store.js").ToastApi;',
    `export type { ${storeTypeNames} } from "../../dist/types/components/toast/toast.store.js";`,
    "",
  ].join("\n");
  await writeText(r("packages/web-components/toast.js"), toastJs);
  await writeText(r("packages/web-components/toast.d.ts"), toastDts);
}

async function main() {
  const options = parseBuildOptions(process.argv.slice(2));
  const recipeFiles = await collectRecipeFiles();
  const filesToExtract =
    options.slug && !options.indexesOnly
      ? recipeFiles.filter(
          (file) =>
            file ===
              `src/components/${options.slug}/${options.slug}.recipe.ts` ||
            file === `src/patterns/${options.slug}/${options.slug}.recipe.ts` ||
            (options.slug === "card" &&
              file === "src/components/card-grid/card-grid.recipe.ts")
        )
      : recipeFiles;
  const recipes = await Promise.all(
    filesToExtract.map((file) => extractRecipe(file))
  );
  const recipesForValidation =
    filesToExtract.length === recipeFiles.length
      ? recipes
      : await Promise.all(recipeFiles.map((file) => extractRecipe(file)));
  await validateExtractedSizeRelations(recipesForValidation);
  validateExtractedAxisVisibility(recipesForValidation);
  for (const recipe of recipesForValidation) validateAuthoredComponentReconciliation(recipe);

  for (const recipe of recipes) {
    reportAxisNamingViolations(recipe);
  }

  if (
    options.slug &&
    !options.indexesOnly &&
    !recipes.some((recipe) => recipe.slug === options.slug)
  ) {
    throw new Error(`No recipe found for slug: ${options.slug}`);
  }

  if (options.indexesOnly) {
    await buildPackageIndexes(recipes);
    console.error(
      `[build-recipes] ${
        "generated"
      } package indexes`
    );
    return;
  }

  const selectedRecipes = options.slug
    ? recipesForValidation.filter((recipe) => recipe.slug === options.slug || (
        recipe.catalog?.page === "family" && recipe.catalog.members.includes(options.slug)
      ))
    : recipes;

  if (options.slug && selectedRecipes.length === 0) {
    throw new Error(`No recipe found for slug: ${options.slug}`);
  }


  if (!options.slug) {
    await pruneStaleRecipeArtifacts(recipes);
    await pruneStaleRecipeContracts(recipes);
  }

  for (const recipe of selectedRecipes) {
    await buildRecipe(recipe);
    console.error(
      `[build-recipes] ${
        "generated"
      } artifacts for ${recipe.slug}`
    );
  }
  if (!options.slug) {
    await pruneComponentsContract(recipes);
    await buildPackageIndexes(recipes);
  }
  await syncRecipeCatalogIndexes();
}

export { buildContract };

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  main().catch((error) => {
    console.error("[build-recipes] FAILED");
    console.error(error);
    process.exitCode = 1;
  });
}
