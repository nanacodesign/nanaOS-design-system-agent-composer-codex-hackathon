import {
  TEXT_COMPOSITION_COMPONENT_ROLES,
  TEXT_COMPOSITION_GAP_VALUES,
  TEXT_COMPOSITION_SPACING_VALUES,
  TEXT_COMPOSITION_TYPOGRAPHY_ROLES,
  deriveTextCompositionAddress,
  parseTextCompositionAddress,
} from "../foundations/semantics/typography/text-composition/address.mjs";

export const TEXT_COMPOSITION_SIZE_VALUES = Object.freeze(["14", "16", "18"]);

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const fail = (message) => { throw new RangeError(`Text Composition size: ${message}`); };
const assertSize = (value, label) => {
  if (!TEXT_COMPOSITION_SIZE_VALUES.includes(value)) fail(`${label} must be 14, 16, or 18.`);
};

/** Slot identities match the address renderer, including repeated roles. */
export function textCompositionSlotIds(slots) {
  const counts = new Map();
  return slots.map(({ role }) => {
    const count = (counts.get(role) ?? 0) + 1;
    counts.set(role, count);
    const name = role === "tag" ? "tag-row" : role;
    return count === 1 ? name : `${name}-${count}`;
  });
}

function validateValues(values, allowed, label) {
  if (!isRecord(values)) fail(`${label} must map all three sizes.`);
  const keys = Object.keys(values);
  if (keys.length !== TEXT_COMPOSITION_SIZE_VALUES.length || keys.some((key) => !TEXT_COMPOSITION_SIZE_VALUES.includes(key))) {
    fail(`${label} must map exactly 14, 16, and 18.`);
  }
  for (const size of TEXT_COMPOSITION_SIZE_VALUES) {
    if (!allowed.includes(values[size])) fail(`${label}[${size}] is not an allowed semantic size.`);
  }
  if (TEXT_COMPOSITION_SIZE_VALUES.some((size, index, sizes) => index > 0 && Number(values[size]) < Number(values[sizes[index - 1]]))) {
    fail(`${label} must not decrease as size increases.`);
  }
}

/** Resolve from an immutable baseline; no parent styles or DOM are inspected. */
export function resolveTextCompositionSize(binding, size) {
  if (!isRecord(binding)) fail("binding must be an object.");
  const unknown = Object.keys(binding).filter((key) => !["address", "baseSize", "anchor", "slots", "overflow", "gap", "lines", "note"].includes(key));
  if (unknown.length) fail(`unknown binding fields: ${unknown.join(", ")}.`);
  assertSize(binding.baseSize, "baseSize");
  assertSize(size, "size");
  const overflow = binding.overflow ?? "error";
  if (!["error", "clamp"].includes(overflow)) fail("overflow must be error or clamp.");
  const source = parseTextCompositionAddress(binding.address);
  const ids = textCompositionSlotIds(source.slots);
  const policies = binding.slots ?? {};
  if (!isRecord(policies)) fail("slots must be a map of canonical slot IDs.");
  for (const id of Object.keys(policies)) {
    if (!ids.includes(id)) fail(`unknown slot ${id}.`);
  }
  if (binding.anchor !== undefined) {
    const anchor = source.slots[ids.indexOf(binding.anchor)];
    if (!anchor || !TEXT_COMPOSITION_TYPOGRAPHY_ROLES[anchor.role] || anchor.size !== binding.baseSize) {
      fail("anchor must name a typography slot whose baseline size equals baseSize.");
    }
  }
  if (binding.gap !== undefined) {
    validateValues(binding.gap, TEXT_COMPOSITION_GAP_VALUES, "gap");
    if (binding.gap[binding.baseSize] !== source.gap) fail("gap at baseSize must match the baseline address.");
  }
  const linePolicies = binding.lines === undefined ? [] : binding.lines;
  if (!Array.isArray(linePolicies) || linePolicies.length > source.lines.length) {
    fail("lines must be an array of policies for existing visual rows.");
  }
  const lines = source.lineSettings.map((settings, index) => ({ ...settings }));
  for (const [index, policy] of linePolicies.entries()) {
    const label = `lines[${index}]`;
    if (!isRecord(policy)) fail(`${label} must be an object.`);
    for (const [key, values] of Object.entries(policy)) {
      if (!["gapBefore", "inlineGap", "wrapGap"].includes(key)) fail(`${label} has unknown spacing field ${key}.`);
      validateValues(values, TEXT_COMPOSITION_SPACING_VALUES, `${label}.${key}`);
      const baseline = key === "gapBefore" && index === 0 ? "0" : source.lineSettings[index][key] ?? source.gap;
      if (values[binding.baseSize] !== baseline) fail(`${label}.${key} at baseSize must match the baseline address.`);
      if (key === "gapBefore" && index === 0 && TEXT_COMPOSITION_SIZE_VALUES.some((value) => values[value] !== "0")) {
        fail(`${label}.gapBefore must remain 0 on the first visual row.`);
      }
      lines[index][key] = values[size];
    }
  }
  const shift = TEXT_COMPOSITION_SIZE_VALUES.indexOf(size) - TEXT_COMPOSITION_SIZE_VALUES.indexOf(binding.baseSize);
  const slots = source.slots.map((slot, index) => {
    const id = ids[index];
    const typography = TEXT_COMPOSITION_TYPOGRAPHY_ROLES[slot.role];
    const policy = policies[id] ?? (typography && slot.role !== "display" ? "scale" : "fixed");
    if (policy === "fixed") return slot;
    if (isRecord(policy)) {
      if (Object.keys(policy).some((key) => key !== "values")) fail(`slot ${id} accepts only a values map.`);
      if (slot.scale) fail(`fluid slot ${id} must stay fixed.`);
      validateValues(policy.values, (typography ?? TEXT_COMPOSITION_COMPONENT_ROLES[slot.role]).sizes, `slot ${id}`);
      if (policy.values[binding.baseSize] !== slot.size) fail(`slot ${id} at baseSize must match the baseline address.`);
      return { ...slot, size: policy.values[size] };
    }
    if (policy !== "scale") fail(`slot ${id} must use scale, fixed, or an explicit values map.`);
    if (!typography || slot.scale) fail(`slot ${id} requires fixed or an explicit public size map.`);
    const target = typography.sizes.indexOf(slot.size) + shift;
    if ((target < 0 || target >= typography.sizes.length) && overflow === "error") {
      fail(`slot ${id} exceeds its ${slot.role} size ladder at size ${size}; declare fixed, a values map, or overflow: clamp.`);
    }
    return { ...slot, size: typography.sizes[Math.max(0, Math.min(target, typography.sizes.length - 1))] };
  });
  if (binding.anchor !== undefined && slots[ids.indexOf(binding.anchor)].size !== size) {
    fail("anchor must resolve to the requested size.");
  }
  return parseTextCompositionAddress(deriveTextCompositionAddress({
    gap: binding.gap?.[size] ?? source.gap,
    lines,
    slots,
  }));
}

/** The same resolved addresses feed contracts, catalog tables, and consumers. */
export function resolveTextCompositionSizeValues(binding, sizes = TEXT_COMPOSITION_SIZE_VALUES) {
  return Object.fromEntries(sizes.map((size) => [size, resolveTextCompositionSize(binding, size).id]));
}

export function resolveSizeRelationCompositions(sizeRelations, sizes = TEXT_COMPOSITION_SIZE_VALUES) {
  const bindings = sizeRelations?.compositions ?? {};
  if (!isRecord(bindings)) fail("sizeRelations.compositions must be an object.");
  return Object.fromEntries(Object.entries(bindings).map(([name, binding]) => {
    if (!name.trim()) fail("composition binding names must not be empty.");
    return [name, resolveTextCompositionSizeValues(binding, sizes)];
  }));
}
