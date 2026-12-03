import { MOTION_POLICY_CONTROLS } from "./policy-values";

export type MotionPolicy = {
  -readonly [Key in keyof typeof MOTION_POLICY_CONTROLS]: typeof MOTION_POLICY_CONTROLS[Key]["values"][number];
};

type PolicyKey = keyof MotionPolicy;
const controls = Object.entries(MOTION_POLICY_CONTROLS) as [PolicyKey, { attribute: string; values: readonly string[]; default: string }][];
const portalParents = new WeakMap<Element, () => Element | null>();

function physicalParent(element: Element): Element | null {
  const root = element.getRootNode();
  // Only a shadow root continues to its host; a detached element host is its
  // own root and exposes itself as `host`.
  if (element.parentElement) return element.parentElement;
  return root.nodeType === 11 && "host" in root ? (root as ShadowRoot).host : null;
}

function policyParent(element: Element): Element | null {
  const source = portalParents.get(element);
  return source ? source() : physicalParent(element);
}

/** Resolve independent axes, keeping any reduced ancestor authoritative. */
export function getMotionPolicy(element?: Element | null): MotionPolicy {
  const policy = Object.fromEntries(controls.map(([key, control]) => [key, control.default])) as MotionPolicy;
  const resolved = new Set<PolicyKey>();
  const visited = new Set<Element>();
  for (let current = element; current && !visited.has(current); current = policyParent(current)) {
    visited.add(current);
    for (const [key, control] of controls) {
      const value = current.getAttribute(control.attribute);
      if (!value || !control.values.includes(value)) continue;
      if (key === "preference") {
        if (value === "none" || (value === "reduced" && policy.preference !== "none")) policy.preference = value;
      } else if (!resolved.has(key)) {
        // Each control's registry limits the value to its corresponding union.
        (policy as Record<string, string>)[key] = value;
        resolved.add(key);
      }
    }
  }
  // Portal policy retains its source axes, but a restrictive destination still
  // wins, matching the CSS rule on actual reduced ancestors.
  for (let current = element; current; current = physicalParent(current)) {
    const preference = current.getAttribute(MOTION_POLICY_CONTROLS.preference.attribute);
    if (preference === "none" || (preference === "reduced" && policy.preference !== "none")) policy.preference = preference;
  }
  return policy;
}

/**
 * Preserve the source scope when a popup is moved to body. Internal inherited
 * attributes avoid overwriting consumer-owned public attributes. Logical
 * ancestry lets nested portals and JS helpers resolve the same source policy.
 */
export function preservePortalMotionPolicy(element: HTMLElement, sourceParent: () => Element | null): { release(): void } {
  const previousSource = portalParents.get(element);
  portalParents.set(element, sourceParent);
  const inheritedAttributes = controls.map(([key, control]) => [key, control.attribute.replace("data-motion-", "data-motion-inherited-")] as const);
  const previous = new Map(inheritedAttributes.map(([, attribute]) => [attribute, element.getAttribute(attribute)]));
  const written = new Map<string, string>();
  let released = false;
  const sync = (): void => {
    if (released) return;
    const policy = getMotionPolicy(sourceParent());
    for (const [key, attribute] of inheritedAttributes) {
      const value = policy[key];
      written.set(attribute, value);
      if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
    }
  };
  sync();
  const win = element.ownerDocument.defaultView;
  const Observer = (win as (Window & typeof globalThis) | null)?.MutationObserver;
  const observer = Observer ? new Observer(sync) : null;
  observer?.observe(element.ownerDocument.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: controls.map(([, control]) => control.attribute),
  });
  return {
    release(): void {
      if (released) return;
      released = true;
      observer?.disconnect();
      if (previousSource) portalParents.set(element, previousSource);
      else portalParents.delete(element);
      for (const [, attribute] of inheritedAttributes) {
        if (element.getAttribute(attribute) !== written.get(attribute)) continue;
        const value = previous.get(attribute);
        if (value === null || value === undefined) element.removeAttribute(attribute);
        else element.setAttribute(attribute, value);
      }
    },
  };
}
