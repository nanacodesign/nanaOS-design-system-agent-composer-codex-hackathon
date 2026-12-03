import type { TextCompositionAddress } from "../foundations/semantics/typography/text-composition/address.mjs";
import {
  validateSizeRelationsForRecipe,
  type SizeRelations,
} from "./size-relations";
import { ASYNC_STATE_VALUES, REQUEST_STATE_VALUES } from "./async-state.mjs";

export type CapabilityMotionHook =
  | "@starting-style"
  | "presence-attr"
  | "panel-dimension"
  | "keyframe-enter"
  | "keyframe-loop";

export type CapabilityMotionSemantic =
  | "enter-150"
  | "enter-200"
  | "enter-300"
  | "enter-500"
  | "exit-150"
  | "exit-200"
  | "exit-300"
  | "panel-expand-500"
  | "panel-expand-750"
  | "panel-collapse-500"
  | "overlay-presence"
  | "emphasis-500"
  | "loop-pulse-1500"
  | "loop-spin-500"
  | "loop-spin-750"
  | "loop-spin-1500";

export type CapabilityMotionPhase = {
  hook: CapabilityMotionHook;
  semantic: CapabilityMotionSemantic;
  dimension?: "height" | "width";
};

export type CapabilityMotion = {
  enter?: "@starting-style" | CapabilityMotionPhase;
  exit?: CapabilityMotionPhase;
  // Continuous keyframe animation (spinner rotate, skeleton pulse,
  // indeterminate progress sweep) — not an enter/exit phase.
  loop?: CapabilityMotionPhase;
  reducedMotion?: "instant";
};

export type CapabilityInteractionDemos = {
  focus?: string[];
};

export type CapabilityInteraction = {
  nativeControl?: string;
  focus?: string[];
  runtime?: string;
  demos?: CapabilityInteractionDemos;
  [extension: string]: unknown;
};

export type CapabilityOverlayDismiss = {
  escapeKey?: boolean;
  outsidePress?: boolean;
  /** The overlay can close on the browser's Back (dismiss-on-back). */
  back?: boolean;
};

export type CapabilityOverlayPositioning = {
  strategy?: "absolute" | "fixed";
  anchor?: "trigger" | "control" | "pointer";
  placement?:
    | "bottom-start"
    | "bottom-center"
    | "top-center"
    | "right-center"
    | "left-center"
    | "point";
  matchWidth?: boolean;
  firstFrame?: "measure-before-open";
};

export type CapabilityOverlay = {
  portal?: boolean | "body" | "self";
  positioning?: CapabilityOverlayPositioning;
  focusTrap?: boolean;
  initialFocus?: "first-tabbable" | "popup" | "trigger" | "none";
  returnFocus?: boolean;
  dismiss?: CapabilityOverlayDismiss;
  scrollLock?: boolean;
  modal?: boolean;
  [extension: string]: unknown;
};

export type CapabilityMetadata = {
  motion?: CapabilityMotion;
  interaction?: CapabilityInteraction;
  media?: Record<string, unknown>;
  overlay?: CapabilityOverlay;
  surface?: Record<string, unknown>;
};

export type RecipeSlot = {
  name: string;
  description: string;
  className: string;
  element: string;
  // Text Composition slots declare derived addresses, never a
  // name-based selector or a component-local anatomy alias.
  textComposition?:
    | TextCompositionAddress
    | readonly TextCompositionAddress[];
};

export type RecipeProp = {
  name: string;
  // Documentation label; the public prop/attribute keeps its canonical name.
  displayName?: string;
  // Explicit HTML attribute when it cannot be derived mechanically from the
  // camelCase prop name. The recipe extractor also discovers this from the
  // matching @property declaration, but keeping it in the public metadata
  // type keeps tooling overrides explicit.
  attribute?: string;
  // Optional public type name for enum axes whose mechanical
  // ComponentName + PropName form would repeat a word.
  typeName?: string;
  // string[] = an enum axis (emitted as a union type + radio control in the
  // playground). A plain string = a TypeScript type emitted verbatim into the
  // React wrapper signature — usually "string" or "boolean", "number" for native
  // numeric attributes (minlength/maxlength), or a structural literal for
  // framework-shaped complex props (e.g. a structured options array:
  // "Array<{ label: string; value?: string }>").
  type: string[] | string;
  default?: string | number | boolean | readonly unknown[];
  description?: string;
  // Keep the prop public but exclude it from generated Playground controls and
  // the values exposed by Playground change summaries when it is false.
  playgroundControl?: boolean;
  // States that the prop is public variant vocabulary, so it needs a variant
  // note. A component recipe's props are indexed either way; a Pattern guide
  // needs the flag.
  systemIndex?: boolean;
};

type BaseExample = {
  id: string;
  title: string;
  previewLabel?: string;
  previewGroup?: boolean;
  previewCustomElement?: boolean;
  default?: boolean;
  // Axis-row label split: a short value name over a descriptive caption (
  // sidebar axis compares). Optional metadata consumed by the preview renderer.
  labelValue?: string;
  labelCaption?: string;
};

export type MarkupExample = BaseExample & {
  group: string;
  props?: Record<string, string>;
  html: string;
  webComponentHtml: string;
};

export type StructuredExample = BaseExample & {
  props?: Record<string, string>;
  messageTone: string;
  role: "status" | "alert";
  icon?: string;
  heading?: string;
  title?: string;
  description?: string;
  metaHtml?: string;
  actionText?: string;
  actionStyle?: "filled" | "outlined" | "transparent" | "text";
};

export type RecipeExample = MarkupExample | StructuredExample;

export type RecipeAccessibility = {
  ariaRequirements: string[];
  minTargetSize?: string;
  requiresFocusVisible?: boolean;
  keyboard?: Record<string, string>;
  [extension: string]: unknown;
};

export type RecipeSemanticBlock = {
  element: string;
  class?: string;
  className?: string;
  purpose?: string;
  requiredAttributes?: string[];
  requiredChildren?: string[];
  activation?: string[];
  disabledPattern?: string;
  [extension: string]: unknown;
};

export type RecipeSemantics = Record<string, RecipeSemanticBlock>;

export type RecipeRuntime = {
  module?: string;
  autoInitSelector?: string;
  attributes?: Record<string, string>;
  events?: Record<string, string>;
};

// Neutral, framework-agnostic event metadata. One entry per event the
// component emits. The neutral source owns event identity (name +
// detail shape); each per-framework emitter turns it into the framework-shaped
// binding (React: an on<EventCamel> prop + addEventListener bridge). Also
// surfaced in contracts/components.json so events are discoverable to agents.
export type RecipeEvent = {
  // Canonical kebab event name, exactly as declared on @Event({ eventName })
  // (e.g. "switch-change").
  name: string;
  // Structural TypeScript literal of the CustomEvent detail, inlined into the
  // React wrapper as CustomEvent<…> (e.g. "{ checked: boolean }"). Kept as a
  // literal rather than a named import because the React .d.ts staging compile
  // cannot resolve recipe detail types from the generated declarations.
  detail: string;
  // Optional override of the generated React prop name. Default is
  // on<EventCamel> derived from `name` (switch-change → onSwitchChange).
  reactProp?: string;
  // Human/agent-facing description of when the event fires.
  description?: string;
};

export type RecipePlaygroundMode = {
  value: string;
  label: string;
};

export type RecipeCatalog = {
  // A companion is documented on another component's page: the recipe has no
  // catalog page of its own, and every link goes to targetSlug's page in mode
  // at anchor.
  page: "companion";
  targetSlug: string;
  anchor?: string;
  mode?: string;
} | {
  // Catalog grouping only: each member keeps an independent recipe and API.
  page: "family";
  members: readonly string[];
};

export type RecipeSupportedTokenMapEntry = {
  name: string;
  value: string;
  status?: "supported" | "mapped" | "unsupported";
  note?: string;
};

export type RecipeSupportedTokenMapGroup = {
  name: string;
  description?: string;
  entries: RecipeSupportedTokenMapEntry[];
};

export type RecipeSupportedTokenMap = {
  description: string;
  source?: string;
  groups: RecipeSupportedTokenMapGroup[];
};

export type RecipeCompositionItem = {
  selector?: string;
  href?: string;
  name?: string;
  group?: string;
  status?: string;
  description: string;
};

export type RecipeCompositionTree = {
  name: string;
  description?: string;
  includeInAnatomy?: boolean;
  textComposition?: TextCompositionAddress;
  lines: readonly string[] | string;
  items?: readonly RecipeCompositionItem[];
};

export type RecipeAnatomyExample = {
  selector: string;
  label?: string;
  status?: string;
  description?: string;
  html: string;
};

export type RecipeMarkup = {
  anatomyNote?: string;
  compositionTitle?: string;
  compositionTrees?: readonly RecipeCompositionTree[];
  anatomyExamples?: readonly RecipeAnatomyExample[];
  [extension: string]: unknown;
};

export type RecipePreviewPrompt = {
  title: string;
  prompt: string;
};

export type RecipeLivePreview = {
  adapter: string;
};

export type RecipeAxisVisibilityCondition = {
  axis: string;
  values: readonly string[];
};

// Authored consumer-reconciliation minimum. Structural fields such
// as registration, bindings, style roots, and accessibility checks derive
// from the generated contract; author only what cannot be inferred.
export type RecipeReconciliation = {
  /** File-name fragments that suggest a product reimplemented this component. */
  signals: readonly string[];
  /** Case-insensitive source substrings that must also be present. */
  requires?: readonly string[];
  /** Capability slugs; defaults to the component slug. */
  supported?: readonly string[];
  excluded?: readonly { capability: string; reason: string }[];
  verification?: readonly (string | { check: string; when: string | null })[];
  recommendations?: readonly { pattern: string; intent: string; when: string }[];
};

export type NanaComponentRecipe = {
  // Pattern-owned interfaces use the same registration and adapter emitters;
  // their visual implementation and public metadata stay in src/patterns.
  owner?: "pattern";
  guideSource?: string;
  omitProps?: readonly string[];
  name: string;
  slug: string;
  reconciliation: RecipeReconciliation;
  tag: string;
  description: string;
  version: string;
  source: string;
  summary: string;
  catalogTags?: string[];
  variants: Record<string, string[]>;
  defaults: Record<string, string | boolean>;
  // Optional sample-data overrides for the generated Catalog Playground. These
  // stay outside the runtime defaults so a Playground can demonstrate a
  // domain-specific composition without changing the standalone preview.
  playgroundDefaults?: Record<string, string | boolean>;
  // A sample value the generated Playground writes while its read-only Switch
  // is on and the value is empty: a read-only field shows no placeholder,
  // so the state would otherwise show as a blank field.
  playgroundReadOnlyValue?: string;
  // Values selected by the public `slots` string. Native insertion slots
  // remain in `slots` below; these rules describe visible content instead.
  contentSlots?: {
    values: readonly string[];
    defaults: readonly string[];
    required?: readonly string[];
    exclusive?: readonly (readonly string[])[];
    standalone?: readonly string[];
    singleWhenLabelHidden?: boolean;
    allowEmpty?: boolean;
  };
  // Editor-only selection of optional authored regions. Generated markup uses
  // existing insertion slots/children; this does not add a runtime prop.
  playgroundSlots?: {
    values: readonly string[];
    defaults: readonly string[];
    required?: readonly string[];
    exclusive?: readonly (readonly string[])[];
    standalone?: readonly string[];
    allowEmpty?: boolean;
  };
  // Editor-only: optional add-ons folded into one "option" Checkbox Field Set
  // closing Configuration. Each entry checks one canonical literal of a prop
  // or Playground slot; emptyValue overrides the unchecked prop's default.
  // requires (prop:value|value;…) names the choices it needs to render,
  // which the Catalog moves there when it is checked.
  playgroundOptions?: readonly { prop: string; value: string; label?: string; requires?: string; emptyValue?: string }[];
  // Optional Catalog metadata for a variant or boolean control whose meaning depends on
  // another public enum axis. Runtime component props remain independent: the
  // Catalog hides an inapplicable control without clearing its authored value.
  axisVisibleWhen?: Readonly<Record<string, RecipeAxisVisibilityCondition>>;
  // Optional metadata describing geometry intentionally coupled to a public
  // enum axis. This is not a runtime prop and never emits CSS.
  sizeRelations?: SizeRelations;
  props?: RecipeProp[];
  previewCss?: string;
  // Optional Catalog Live Preview that mirrors Playground state in a real
  // top-level browser viewport. The Catalog owns transport; the adapter owns
  // only the destination fixture.
  livePreview?: RecipeLivePreview;
  // Opt into the recipe's live web-component examples in the standalone
  // preview when the interaction or motion is part of the component contract.
  previewCustomElement?: boolean;
  previewGroupOrder?: string[];
  previewGroupNotes?: Record<string, string>;
  previewGroupPrompts?: Record<string, RecipePreviewPrompt[]>;
  slots: RecipeSlot[];
  tokens: Record<string, unknown>;
  // Interaction, availability, and lifecycle states for the technical state matrix.
  // Validation/result feedback belongs in examples/props as Status, not here.
  states: string[];
  externalSource?: Record<string, unknown>;
  supportedTokenMap?: RecipeSupportedTokenMap;
  distribution?: Record<string, unknown>;
  markup?: RecipeMarkup;
  categories?: Record<string, unknown>;
  capabilities: CapabilityMetadata;
  accessibility: RecipeAccessibility;
  semantics?: RecipeSemantics;
  runtime?: RecipeRuntime;
  events?: RecipeEvent[];
  packageTypes?: string[];
  constraints: string[];
  examples: RecipeExample[];
  playgroundModes?: RecipePlaygroundMode[];
  // Optional per-host playground stage markup (mustache-templated). Lets a
  // component reuse its showcase composition fragments for the catalog
  // playground instead of re-authoring them in the build script.
  playgroundStage?: Record<string, string>;
  catalog?: RecipeCatalog;
};

const REQUIRED_FIELDS: (keyof NanaComponentRecipe)[] = [
  "name",
  "slug",
  "tag",
  "description",
  "version",
  "source",
  "summary",
  "variants",
  "defaults",
  "slots",
  "tokens",
  "states",
  "capabilities",
  "accessibility",
  "constraints",
  "examples",
];

function isMarkupExample(example: RecipeExample): example is MarkupExample {
  return typeof (example as MarkupExample).html === "string";
}

function isStructuredExample(
  example: RecipeExample
): example is StructuredExample {
  return typeof (example as StructuredExample).role === "string";
}

// axis-naming rules. Phase-in: warn-only by default, throw only when
// NANAOS_RECIPE_STRICT=1 so the build does not break before the sweep PRs land.
const AXIS_KEY_CAMEL = /^[a-z][a-zA-Z0-9]*$/;
const AXIS_BOOLEAN_PAIRS: ReadonlyArray<ReadonlySet<string>> = [
  new Set(["true", "false"]),
  new Set(["on", "off"]),
];

function isBooleanAxis(values: string[]): boolean {
  if (values.length !== 2) return false;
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
function isAsyncStateAxis(values: string[]): boolean {
  return [ASYNC_STATE_VALUES, REQUEST_STATE_VALUES].some((vocabulary) =>
    values.length === vocabulary.length &&
    vocabulary.every((value) => values.includes(value)));
}

function collectAxisViolations(recipe: NanaComponentRecipe): string[] {
  const issues: string[] = [];
  const variants = recipe.variants ?? {};
  for (const [axis, values] of Object.entries(variants)) {
    if (!AXIS_KEY_CAMEL.test(axis)) {
      issues.push(
        `R1 axis key "${axis}" is not camelCase (expected /^[a-z][a-zA-Z0-9]*$/).`
      );
    }
    if (!Array.isArray(values)) continue;
    if (values.includes("default") && !isAsyncStateAxis(values)) {
      issues.push(
        `R2 axis "${axis}" lists "default" as a value (move default selection into recipe.defaults).`
      );
    }
    if (isBooleanAxis(values)) {
      issues.push(
        `R3 axis "${axis}" is a boolean (${values.join(
          "|"
        )}); convert to a presence attribute.`
      );
    }
  }
  return issues;
}

function reportAxisViolations(recipe: NanaComponentRecipe): void {
  const issues = collectAxisViolations(recipe);
  if (issues.length === 0) return;
  const strict =
    typeof process !== "undefined" && process.env?.NANAOS_RECIPE_STRICT === "1";
  const header = `Recipe ${
    recipe.slug
  }: axis-naming violations:\n - ${issues.join("\n - ")}`;
  if (strict) {
    throw new Error(header);
  }
  console.warn(header);
}

export function validateAxisVisibilityForRecipe(
  recipe: NanaComponentRecipe
): void {
  if (recipe.axisVisibleWhen === undefined) return;
  if (
    !recipe.axisVisibleWhen ||
    Array.isArray(recipe.axisVisibleWhen) ||
    typeof recipe.axisVisibleWhen !== "object"
  ) {
    throw new Error(
      `Recipe ${recipe.slug}: axisVisibleWhen must be Record<string, { axis: string; values: string[] }>.`
    );
  }

  for (const [dependentAxis, condition] of Object.entries(
    recipe.axisVisibleWhen
  )) {
    const dependentValues = recipe.variants?.[dependentAxis];
    const isBooleanProp = recipe.props?.some(
      (prop) => prop.name === dependentAxis && prop.type === "boolean"
    );
    if (!Array.isArray(dependentValues) && !isBooleanProp) {
      throw new Error(
        `Recipe ${recipe.slug}: axisVisibleWhen targets unknown variant axis "${dependentAxis}".`
      );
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
      throw new Error(
        `Recipe ${recipe.slug}: axisVisibleWhen.${dependentAxis} requires a controlling axis and at least one string value.`
      );
    }
    if (condition.axis === dependentAxis) {
      throw new Error(
        `Recipe ${recipe.slug}: axisVisibleWhen.${dependentAxis} cannot depend on itself.`
      );
    }
    if (new Set(condition.values).size !== condition.values.length) {
      throw new Error(
        `Recipe ${recipe.slug}: axisVisibleWhen.${dependentAxis} contains duplicate values.`
      );
    }
    const controllingValues = recipe.variants?.[condition.axis];
    if (!Array.isArray(controllingValues)) {
      throw new Error(
        `Recipe ${recipe.slug}: axisVisibleWhen.${dependentAxis} references unknown variant axis "${condition.axis}".`
      );
    }
    const unsupportedValues = condition.values.filter(
      (value) => !controllingValues.includes(value)
    );
    if (unsupportedValues.length > 0) {
      throw new Error(
        `Recipe ${recipe.slug}: axisVisibleWhen.${dependentAxis} lists values outside ${condition.axis}: ${unsupportedValues.join(
          ", "
        )}.`
      );
    }
  }
}

export function defineRecipe<
  TDefaults extends Record<string, string | boolean>,
  T extends Omit<NanaComponentRecipe, "defaults">,
>(recipe: T & { defaults: TDefaults }): T & { defaults: TDefaults } {
  for (const field of REQUIRED_FIELDS) {
    if (recipe[field] === undefined) {
      throw new Error(
        `Recipe ${
          recipe?.slug ?? "<unknown>"
        } is missing required field: ${field}`
      );
    }
  }

  if (
    !recipe.variants ||
    Array.isArray(recipe.variants) ||
    typeof recipe.variants !== "object"
  ) {
    throw new Error(
      `Recipe ${recipe.slug}: variants must be Record<string, string[]> (e.g. { surface: ["primary", "secondary"] }).`
    );
  }

  reportAxisViolations(recipe);

  validateAxisVisibilityForRecipe(recipe);

  if (recipe.sizeRelations !== undefined) {
    validateSizeRelationsForRecipe(recipe.sizeRelations, recipe);
  }

  if (
    !recipe.accessibility ||
    !Array.isArray(recipe.accessibility.ariaRequirements)
  ) {
    throw new Error(
      `Recipe ${recipe.slug}: accessibility.ariaRequirements must be a string array.`
    );
  }

  if (!Array.isArray(recipe.examples) || recipe.examples.length === 0) {
    throw new Error(
      `Recipe ${recipe.slug}: examples must be a non-empty array.`
    );
  }

  for (const example of recipe.examples as RecipeExample[]) {
    const exampleId = (example as BaseExample).id;
    const exampleTitle = (example as BaseExample).title;
    if (!exampleId || !exampleTitle) {
      throw new Error(`Recipe ${recipe.slug}: example missing id/title.`);
    }
    const isMarkup = isMarkupExample(example);
    const isStructured = isStructuredExample(example);
    if (!isMarkup && !isStructured) {
      throw new Error(
        `Recipe ${recipe.slug}: example "${exampleId}" must be either a MarkupExample (html + webComponentHtml) or StructuredExample (role + messageTone).`
      );
    }
    if (isMarkup) {
      const markup = example as MarkupExample;
      if (!markup.html || !markup.webComponentHtml || !markup.group) {
        throw new Error(
          `Recipe ${recipe.slug}: MarkupExample "${exampleId}" requires group, html, and webComponentHtml.`
        );
      }
    }
    if (isStructured) {
      const structured = example as StructuredExample;
      if (!structured.messageTone || !structured.role) {
        throw new Error(
          `Recipe ${recipe.slug}: StructuredExample "${exampleId}" requires messageTone and role.`
        );
      }
    }
  }

  return recipe;
}
