// =============================================================================
// Pointer state: a component's real :hover and :active paint without a pointer.
//
// A page cannot move the reader's pointer, and the Motion canon forbids
// imitating hover with synthetic pointer events or preview-only classes. The
// Transitions catalog's Replay and the Scene pattern's cursor instead derive
// an isolated attribute selector from the loaded component CSS: every rule
// whose selector requires :hover or :active is copied with the pseudo-class
// rewritten to [data-pointer-hover] or [data-pointer-active], keeping its
// declarations, its @layer, @supports and @media conditions, and its place in
// the cascade. Only the pointer capability queries ((hover: hover), with or
// without (pointer: fine)) are unwrapped, because the attribute is set on
// purpose. Only the branches of a selector list that require the state are
// copied: `.button:active, .button.is-active` derives
// `.button[data-pointer-active]` alone, so installing the derived sheet
// changes nothing that carries no attribute. A reference inside :not() or
// :has() is a condition, not a requirement, and never qualifies a branch.
//
// Every function here is self-contained (no module state is read inside a
// function body), so a catalog example can inline its source into standalone
// code with toString().
// =============================================================================

export const POINTER_STATES = Object.freeze(["hover", "active"]);

/** `[data-pointer-<state>]`: the attribute a derived rule selects on. */
export function pointerStateAttribute(state) {
  if (state !== "hover" && state !== "active") throw new RangeError(`Unknown pointer state: ${state}`);
  return `data-pointer-${state}`;
}

/**
 * Rewrite one selector list. Returns the derived selector (only the branches
 * that require one of `states`, with the pseudo-class replaced by its
 * attribute) and the states it found, or null when no branch requires one.
 * Strings, attribute selectors and nested function arguments are respected;
 * `:is()` / `:where()` keep only their qualifying alternatives.
 */
export function rewritePointerSelector(selector, states = ["hover", "active"]) {
  const split = text => {
    const parts = [];
    let start = 0, depth = 0, quote = null;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (quote) { if (char === "\\") i++; else if (char === quote) quote = null; continue; }
      if (char === '"' || char === "'") quote = char;
      else if (char === "(" || char === "[") depth++;
      else if (char === ")" || char === "]") depth--;
      else if (char === "," && depth === 0) { parts.push(text.slice(start, i).trim()); start = i + 1; }
    }
    parts.push(text.slice(start).trim());
    return parts.filter(Boolean);
  };
  const closeOf = (text, open, openChar, closeChar) => {
    let depth = 0, quote = null;
    for (let i = open; i < text.length; i++) {
      const char = text[i];
      if (quote) { if (char === "\\") i++; else if (char === quote) quote = null; continue; }
      if (char === '"' || char === "'") quote = char;
      else if (char === openChar) depth++;
      else if (char === closeChar && --depth === 0) return i + 1;
    }
    return text.length;
  };
  const found = new Set();
  const branch = text => {
    let out = "";
    let required = false;
    for (let i = 0; i < text.length;) {
      const char = text[i];
      if (char === '"' || char === "'") {
        let end = i + 1;
        while (end < text.length && text[end] !== char) end += text[end] === "\\" ? 2 : 1;
        out += text.slice(i, end + 1); i = end + 1; continue;
      }
      if (char === "[") { const end = closeOf(text, i, "[", "]"); out += text.slice(i, end); i = end; continue; }
      if (char === ":") {
        const fn = /^:(is|where|not|has)\(/.exec(text.slice(i));
        if (fn) {
          const open = i + fn[0].length - 1;
          const end = closeOf(text, open, "(", ")");
          const alternatives = split(text.slice(open + 1, end - 1)).map(branch);
          if (fn[1] === "is" || fn[1] === "where") {
            const hits = alternatives.filter(alternative => alternative.required);
            if (hits.length) { required = true; out += `:${fn[1]}(${hits.map(hit => hit.text).join(", ")})`; }
            else out += text.slice(i, end);
          } else out += `:${fn[1]}(${alternatives.map(alternative => alternative.text).join(", ")})`;
          i = end; continue;
        }
        const state = states.find(name => text.startsWith(`:${name}`, i) && !/[a-z0-9-]/i.test(text[i + 1 + name.length] ?? ""));
        if (state) { out += `[data-pointer-${state}]`; required = true; found.add(state); i += 1 + state.length; continue; }
      }
      out += char; i++;
    }
    return { text: out, required };
  };
  const kept = split(selector).map(branch).filter(part => part.required);
  if (!kept.length) return null;
  return { selector: kept.map(part => part.text).join(", "), states: [...found] };
}

/**
 * The derived CSS for `document`, and how many rules each state found.
 * `states` defaults to both; `filter` (a RegExp or a function on the selector
 * text) narrows which rules are derived. A disabled sheet is left out; a
 * sheet that cannot be read (cross-origin) is listed in `skipped`, so a
 * caller knows the derivation may be incomplete. A sheet's or an @import's
 * media query wraps what it contributes. Zero rules for a state means the
 * loaded CSS has no paint for it: callers report that, never a silent success.
 */
export function pointerStateStyleText(document, options = {}) {
  const states = (options.states ?? ["hover", "active"]).filter(state => state === "hover" || state === "active");
  const filter = options.filter;
  const accepts = selector => !filter || (filter instanceof RegExp ? filter.test(selector) : filter(selector));
  const counts = Object.fromEntries(states.map(state => [state, 0]));
  const skipped = [];
  const pointerQuery = condition => /^\(\s*hover\s*:\s*hover\s*\)(?:\s+and\s+\(\s*pointer\s*:\s*fine\s*\))?$/.test(String(condition ?? "").trim());
  // A sheet or an @import that applies only under a media query (a dark
  // stylesheet, print) keeps that condition around everything derived from it.
  const underMedia = (media, text) => {
    const condition = String(media?.mediaText ?? media ?? "").trim();
    return !text || !condition || condition === "all" ? text : `@media ${condition}{${text}}\n`;
  };
  const sheetRules = (sheet, href) => {
    if (!sheet || sheet.disabled) return null;
    try { return sheet.cssRules; } catch (error) { skipped.push({ href: sheet.href ?? href ?? null, reason: error?.name ?? "inaccessible" }); return null; }
  };
  const rewrite = list => {
    let text = "";
    for (const rule of list) {
      if (rule.selectorText) {
        if (!accepts(rule.selectorText)) continue;
        const derived = rewritePointerSelector(rule.selectorText, states);
        if (!derived) continue;
        for (const state of derived.states) counts[state]++;
        text += `${derived.selector}{${rule.style.cssText}}\n`;
        continue;
      }
      if (rule.styleSheet) {
        const imported = sheetRules(rule.styleSheet, rule.href);
        if (imported) text += underMedia(rule.media, rewrite(imported));
        continue;
      }
      if (!rule.cssRules) continue;
      const inner = rewrite(rule.cssRules);
      if (!inner) continue;
      if (pointerQuery(rule.conditionText)) { text += inner; continue; }
      text += `${rule.cssText.slice(0, rule.cssText.indexOf("{")).trim()}{${inner}}\n`;
    }
    return text;
  };
  let text = "";
  for (const sheet of document.styleSheets) {
    if (sheet.ownerNode?.hasAttribute?.("data-pointer-state-styles")) continue;
    const rules = sheetRules(sheet);
    if (rules) text += underMedia(sheet.media, rewrite(rules));
  }
  return { text, rules: counts, skipped };
}

/**
 * Install the derived rules once per document (reference counted) and return
 * `supports(state)`, which is false when the loaded CSS paints nothing for
 * that state, and `release()`. `refresh()` rebuilds the text in place after
 * the document's stylesheets changed.
 */
export function installPointerStateStyles(document, options = {}) {
  const key = "__nanaosPointerState";
  const entries = (document[key] ??= new Map());
  const id = `${(options.states ?? ["hover", "active"]).join("+")}|${options.filter ? String(options.filter) : "*"}`;
  let entry = entries.get(id);
  if (!entry) {
    const style = document.createElement("style");
    style.setAttribute("data-pointer-state-styles", id);
    const derived = pointerStateStyleText(document, options);
    style.textContent = derived.text;
    (document.head ?? document.documentElement).append(style);
    entry = { style, rules: derived.rules, skipped: derived.skipped, refs: 0 };
    entries.set(id, entry);
  }
  entry.refs++;
  let released = false;
  return {
    attribute: pointerStateAttribute,
    supports: state => (entry.rules[state] ?? 0) > 0,
    rules: () => ({ ...entry.rules }),
    /** Sheets the derivation could not read; while any is listed, supports() may understate. */
    skipped: () => entry.skipped.map(item => ({ ...item })),
    complete: () => entry.skipped.length === 0,
    refresh() {
      const derived = pointerStateStyleText(document, options);
      entry.style.textContent = derived.text;
      entry.rules = derived.rules;
      entry.skipped = derived.skipped;
    },
    release() {
      if (released) return;
      released = true;
      entry.refs--;
      if (entry.refs > 0) return;
      entry.style.remove();
      entries.delete(id);
    },
  };
}

/**
 * Set or clear a pointer state on an element. A registered host's paint lives
 * on its rendered root (n-button renders button.button), so the attribute also
 * goes on the host's direct element children; everything is cleared the same way.
 */
export function setPointerState(element, state, on = true) {
  const attribute = pointerStateAttribute(state);
  const targets = [element, ...(element.localName?.includes("-") ? Array.from(element.children) : [])];
  for (const target of targets) {
    if (on) target.setAttribute(attribute, "");
    else target.removeAttribute(attribute);
  }
}
