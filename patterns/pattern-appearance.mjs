/** Public appearance values shared by composed patterns. */
export const PATTERN_APPEARANCES = Object.freeze(["neutral", "brand"]);
export const normalizePatternAppearance = value => value === "brand" ? "brand" : "neutral";

// Forward through public component APIs before custom elements render. Explicit
// child values belong to the caller and always win over the pattern default.
const APPEARANCE_HOSTS = new Set([
  "n-accordion", "n-callout", "n-chip", "n-chip-group", "n-list", "n-progress",
  "n-pagination", "n-tabs", "n-table-of-contents", "n-button", "n-checkbox",
  "n-radio", "n-radio-group", "n-switch", "n-calendar", "n-badge", "n-sidebar",
  "n-empty", "n-hover-card", "n-tag",
]);
const VOID_ELEMENTS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const RAW_TEXT_ELEMENTS = new Set(["script", "style", "textarea", "title"]);

export function forwardPatternAppearance(markup, appearance) {
  const stack = [{ name: "", appearance: normalizePatternAppearance(appearance) }];
  return String(markup).replace(/<!--[\s\S]*?-->|<\/?[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi, tag => {
    if (tag.startsWith("<!--")) return tag;
    const closing = /^<\/([\w:-]+)/.exec(tag);
    const parent = stack.at(-1);
    if (RAW_TEXT_ELEMENTS.has(parent.name) && closing?.[1].toLowerCase() !== parent.name) return tag;
    if (closing) {
      const index = stack.findLastIndex(entry => entry.name === closing[1].toLowerCase());
      if (index > 0) stack.length = index;
      return tag;
    }
    const name = /^<([\w:-]+)/.exec(tag)[1].toLowerCase();
    const attributes = new Map();
    for (const match of tag.slice(name.length + 1).matchAll(/\s+([^\s=/>]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g)) {
      const raw = match[2] ?? "";
      attributes.set(match[1].toLowerCase(), /^["']/.test(raw) ? raw.slice(1, -1) : raw);
    }
    let value = parent.appearance;
    if (attributes.has("data-brand-color")) value = null; // Explicit color scopes remain caller-owned.
    if (attributes.has("data-appearance")) value = normalizePatternAppearance(attributes.get("data-appearance"));
    if (APPEARANCE_HOSTS.has(name)) {
      if (attributes.has("appearance")) value = normalizePatternAppearance(attributes.get("appearance"));
      else if (value !== null) tag = tag.replace(/\/?>(?=$)/, ending => ` appearance="${value}"${ending}`);
    }
    if (!VOID_ELEMENTS.has(name) && !/\/>$/.test(tag)) stack.push({ name, appearance: value });
    return tag;
  });
}

/**
 * Mounting gives the pattern ownership of its composed child appearance,
 * including defaults reflected by already-hydrated components. Native nested
 * data-appearance / data-brand-color scopes opt out. A child whose appearance
 * is not a pattern appearance (a Tag's success or error) says something the
 * pattern cannot: it keeps its own value. So does a child that says brand in a
 * neutral pattern: brand is no host's default, so a brand the pattern did not
 * write was set by the child's caller (a brand result List in a neutral Search
 * Dialog). A neutral child is every host's default, so it follows the pattern.
 * Disposal restores the values the pattern took over. String rendering
 * separately preserves explicitly authored child props.
 */
// A framework sets an upgraded element's property before the element reflects it.
const childAppearance = node => node.getAttribute("appearance")
  ?? (typeof node.appearance === "string" ? node.appearance : null);
const ownsAppearance = node => {
  const value = childAppearance(node);
  return value !== null && !PATTERN_APPEARANCES.includes(value);
};
export function mountPatternAppearance(root, { appearance, childRoots = [] } = {}) {
  if (!root?.getAttribute || !root?.setAttribute) return () => {};
  const initial = root.getAttribute("data-appearance");
  if (appearance !== undefined || initial === null) {
    root.setAttribute("data-appearance", normalizePatternAppearance(appearance ?? initial));
  }
  const inherited = new Map();
  const written = new WeakMap();
  const callerOwned = new WeakSet();
  const patternValue = () => normalizePatternAppearance(root.getAttribute("data-appearance"));
  const callerBrand = node => childAppearance(node) === "brand" && written.get(node) !== "brand";
  const selector = [...APPEARANCE_HOSTS].join(",");
  const roots = [root, ...childRoots.filter(node => node && node !== root)];
  const collect = scope => {
    const nodes = [...(scope.querySelectorAll?.(selector) ?? [])];
    if (scope.matches?.(selector)) nodes.unshift(scope);
    for (const node of nodes) {
      if (inherited.has(node) || callerOwned.has(node) || ownsAppearance(node)) continue;
      if (patternValue() !== "brand" && callerBrand(node)) { callerOwned.add(node); continue; }
      let boundary = false;
      for (let owner = node.parentElement; owner && !roots.includes(owner); owner = owner.parentElement) {
        const nativeScope = owner.hasAttribute?.("data-appearance") || owner.hasAttribute?.("data-brand-color");
        // Public component render roots reflect their API into data-appearance;
        // those are component implementation, not nested authored scopes.
        const componentRoot = APPEARANCE_HOSTS.has(owner.localName)
          || APPEARANCE_HOSTS.has(owner.parentElement?.localName);
        if (nativeScope && !componentRoot) { boundary = true; break; }
      }
      if (boundary) continue;
      inherited.set(node, node.getAttribute("appearance"));
      // A child that already matches the pattern (forwarded markup, a reflected
      // default) counts as the pattern's own value, so it follows a later change.
      if (childAppearance(node) === patternValue()) written.set(node, patternValue());
    }
  };
  const sync = () => {
    roots.forEach(collect);
    const value = patternValue();
    for (const node of inherited.keys()) {
      if (ownsAppearance(node)) continue;
      // The caller set brand after the pattern took the child over: it is theirs now.
      if (value !== "brand" && callerBrand(node)) {
        inherited.delete(node);
        callerOwned.add(node);
        continue;
      }
      if (node.getAttribute("appearance") !== value) node.setAttribute("appearance", value);
      written.set(node, value);
    }
  };
  sync();
  const Observer = root.ownerDocument?.defaultView?.MutationObserver;
  const observer = Observer ? new Observer(sync) : null;
  observer?.observe(root, { attributes: true, attributeFilter: ["data-appearance"], childList: true, subtree: true });
  for (const node of childRoots) if (node && node !== root) observer?.observe(node, { childList: true, subtree: true });
  return () => {
    observer?.disconnect();
    inherited.forEach((value, node) => {
      if (value === null) node.removeAttribute("appearance");
      else node.setAttribute("appearance", value);
    });
    if (initial === null) root.removeAttribute("data-appearance");
    else root.setAttribute("data-appearance", initial);
  };
}
