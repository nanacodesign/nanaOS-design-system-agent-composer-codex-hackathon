// Consumer reconciliation metadata shared by component and pattern contracts
//. Structural fields derive from the existing contract; authors add
// only semantic intent: capabilities, exclusions, lookalike signals, and
// checks that cannot be inferred. Every public component and pattern must
// author its minimum, so a new one without it fails contract generation.
// The first class on a contract example's root element names the component's
// style root; the slug is the fallback.
function canonicalRootClass(contract, slug) {
  for (const example of Object.values(contract.examples ?? {})) {
    const markup = example?.html;
    if (typeof markup !== "string") continue;
    const match = markup.match(/^\s*<[a-z][\w-]*\s+[^>]*class=["']([^"']+)["']/i);
    if (!match) continue;
    const first = match[1].trim().split(/\s+/)[0];
    if (first) return first;
  }
  return slug;
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const tagPattern = /^n-[a-z0-9-]+$/;
export const RECONCILIATION_KEYS = ["capabilities", "registration", "bindings", "recommendations", "overlap", "verification", "styleRoots"];

function helpers(fail) {
  const text = (value, location) => { if (typeof value !== "string" || !value.trim()) fail(location); };
  const object = (value, location) => { if (!value || typeof value !== "object" || Array.isArray(value)) fail(location); };
  const closed = (value, keys, location) => {
    object(value, location);
    const unknown = Object.keys(value).filter(key => !keys.includes(key));
    if (unknown.length) fail(`${location} (unknown fields: ${unknown.join(", ")})`);
  };
  const array = (value, location) => { if (!Array.isArray(value)) fail(location); };
  const texts = (values, location, pattern = null) => {
    array(values, location);
    values.forEach(value => { text(value, location); if (pattern && !pattern.test(value)) fail(location); });
    if (new Set(values).size !== values.length) fail(`${location} (duplicates)`);
  };
  return { text, object, closed, array, texts };
}

// Validates the generated reconciliation object carried by a contract.
export function validateReconciliation(value, location, fail = where => { throw new Error(`Invalid reconciliation metadata: ${where}`); }) {
  const { text, closed, array, texts } = helpers(fail);
  closed(value, RECONCILIATION_KEYS, location);
  closed(value.capabilities, ["supported", "excluded"], `${location}.capabilities`);
  texts(value.capabilities.supported, `${location}.capabilities.supported`, slugPattern);
  array(value.capabilities.excluded, `${location}.capabilities.excluded`);
  for (const row of value.capabilities.excluded) {
    closed(row, ["capability", "reason"], `${location}.capabilities.excluded`);
    text(row.capability, `${location}.capabilities.excluded.capability`);
    if (!slugPattern.test(row.capability)) fail(`${location}.capabilities.excluded.capability`);
    text(row.reason, `${location}.capabilities.excluded.reason`);
  }
  closed(value.registration, ["consumer", "pattern"], `${location}.registration`);
  for (const key of ["consumer", "pattern"]) texts(value.registration[key], `${location}.registration.${key}`, tagPattern);
  array(value.bindings, `${location}.bindings`);
  for (const row of value.bindings) {
    closed(row, ["option", "selector", "attribute", "renders"], `${location}.bindings`);
    for (const key of ["option", "selector", "attribute"]) text(row[key], `${location}.bindings.${key}`);
    if (row.renders !== null) text(row.renders, `${location}.bindings.renders`);
  }
  array(value.recommendations, `${location}.recommendations`);
  for (const row of value.recommendations) {
    closed(row, ["pattern", "intent", "when"], `${location}.recommendations`);
    for (const key of ["pattern", "intent", "when"]) text(row[key], `${location}.recommendations.${key}`);
  }
  array(value.overlap, `${location}.overlap`);
  for (const row of value.overlap) {
    closed(row, ["description", "signals", "requires"], `${location}.overlap`);
    text(row.description, `${location}.overlap.description`);
    texts(row.signals, `${location}.overlap.signals`);
    if (!row.signals.length) fail(`${location}.overlap.signals (empty)`);
    texts(row.requires, `${location}.overlap.requires`);
  }
  array(value.verification, `${location}.verification`);
  for (const row of value.verification) {
    closed(row, ["check", "when"], `${location}.verification`);
    text(row.check, `${location}.verification.check`);
    if (row.when !== null) text(row.when, `${location}.verification.when`);
  }
  texts(value.styleRoots, `${location}.styleRoots`, /^[a-z][a-z0-9-]*$/);
}

const checks = rows => (rows ?? []).map(row => (typeof row === "string" ? { check: row, when: null } : { when: null, ...row }));

// ── Components: recipe.reconciliation is the authored minimum ─────────────
// { signals: string[], requires?, supported?, excluded?, verification?, recommendations? }
const COMPONENT_AUTHORED_KEYS = ["signals", "requires", "supported", "excluded", "verification", "recommendations"];

export function validateAuthoredComponentReconciliation(recipe) {
  const location = `${recipe.source ?? recipe.slug}: reconciliation`;
  const fail = where => { throw new Error(`Missing or invalid ${where}. Every public component authors reconciliation.signals.`); };
  const { closed, texts } = helpers(fail);
  closed(recipe.reconciliation, COMPONENT_AUTHORED_KEYS, location);
  texts(recipe.reconciliation.signals, `${location}.signals`);
  if (!recipe.reconciliation.signals.length) fail(`${location}.signals (empty)`);
}

export function createComponentReconciliation(recipe, contract) {
  const authored = recipe.reconciliation ?? {};
  const a11y = contract.accessibility ?? {};
  const derivedChecks = [
    ...(a11y["aria-requirements"] ?? []).slice(0, 3),
    ...(a11y.keyboard && Object.keys(a11y.keyboard).length ? [`Keyboard ${Object.keys(a11y.keyboard).join(", ")} behave as documented.`] : []),
    ...(a11y["min-target-size"] ? [`Interactive targets meet ${a11y["min-target-size"]}.`] : []),
    `${contract.tag} matches :defined wherever it renders.`,
  ];
  const summary = String(recipe.summary ?? contract.description ?? "").split(/(?<=\.)\s/)[0];
  return {
    capabilities: { supported: authored.supported ?? [recipe.slug], excluded: authored.excluded ?? [] },
    registration: { consumer: [contract.tag], pattern: [] },
    bindings: (contract.props ?? [])
      .filter(prop => prop.default !== undefined && prop.attribute)
      .map(prop => ({ option: prop.name, selector: contract.tag, attribute: prop.attribute, renders: null })),
    recommendations: authored.recommendations ?? [],
    overlap: [{ description: `A local implementation of ${contract.name}: ${summary}`, signals: [...(authored.signals ?? [recipe.slug])], requires: [...(authored.requires ?? [])] }],
    verification: [...checks(authored.verification), ...checks(derivedChecks)],
    styleRoots: [canonicalRootClass(contract, recipe.slug)].filter(name => /^[a-z][a-z0-9-]*$/.test(name)),
  };
}

// ── Patterns: guide.adoption.reconciliation is the authored minimum ───────
// Authored: capabilities.supported, overlap, verification (each non-empty).
// Derived unless authored: registration, bindings, styleRoots.
const PATTERN_AUTHORED_KEYS = [...RECONCILIATION_KEYS];

export function validateAuthoredPatternReconciliation(id, guide) {
  const location = `src/patterns/${id}/${id}.guide.json: adoption.reconciliation`;
  const fail = where => { throw new Error(`Missing or invalid ${where}. Every public pattern authors capabilities.supported, overlap, and verification.`); };
  const { closed, object, array } = helpers(fail);
  const authored = guide.adoption?.reconciliation;
  closed(authored, PATTERN_AUTHORED_KEYS, location);
  object(authored.capabilities, `${location}.capabilities`);
  array(authored.capabilities.supported, `${location}.capabilities.supported`);
  if (!authored.capabilities.supported.length) fail(`${location}.capabilities.supported (empty)`);
  for (const key of ["overlap", "verification"]) {
    array(authored[key], `${location}.${key}`);
    if (!authored[key].length) fail(`${location}.${key} (empty)`);
  }
}

function rootSelector(root) {
  const trimmed = String(root ?? "").trim();
  return /^(?:[a-z][a-z0-9-]*)?(?:\.[a-z][a-z0-9-]*)?$|^\[[a-z0-9-]+\]$/.test(trimmed) && trimmed ? trimmed : null;
}

export function createPatternReconciliation({ id, guide, options, dependencies, compositionRoot, patternStyleClasses = [] }) {
  const source = guide.adoption?.reconciliation ?? {};
  const patternTags = source.registration?.pattern ?? [];
  const rootClass = String(compositionRoot ?? "").match(/\.([a-z][a-z0-9-]*)/)?.[1];
  const blocks = patternStyleClasses.map(name => name.split(/__|--/)[0]);
  const styleRoots = source.styleRoots ?? [...new Set([
    ...(rootClass ? [rootClass] : []),
    ...(blocks.includes(id) ? [id] : []),
    ...blocks.filter(name => name.startsWith(`${id}-`) && !name.includes("playground")),
  ])].filter(name => !blocks.includes(id) || name === id || !name.startsWith(`${id}-`));
  const selector = rootSelector(compositionRoot) ?? (styleRoots[0] ? `.${styleRoots[0]}` : null);
  const authoredBindings = (source.bindings ?? []).map(row => ({ renders: null, ...row }));
  const derivedBindings = selector
    ? options
      .filter(option => typeof option.attribute === "string" && option.default !== undefined && option.binding !== "runtime")
      .filter(option => !authoredBindings.some(row => row.option === option.name))
      .map(option => ({ option: option.name, selector, attribute: option.attribute, renders: null }))
    : [];
  return {
    capabilities: {
      supported: source.capabilities?.supported ?? [],
      excluded: source.capabilities?.excluded ?? [],
    },
    registration: {
      consumer: source.registration?.consumer ?? dependencies.map(slug => `n-${slug}`).filter(tag => !patternTags.includes(tag)),
      pattern: patternTags,
    },
    bindings: [...authoredBindings, ...derivedBindings],
    recommendations: source.recommendations ?? [],
    overlap: (source.overlap ?? []).map(row => ({ requires: [], ...row })),
    verification: checks(source.verification),
    styleRoots,
  };
}
