import { readFile } from "node:fs/promises";
import ts from "typescript";

// Shared metadata stays in authored component/capability sources. Both the
// generator and handoff audit read the same literals without executing them.
const sources = [
  new URL("../../src/capabilities/async-state.mjs", import.meta.url),
  new URL("../../src/capabilities/surface/container-style/values.ts", import.meta.url),
  new URL("../../src/components/axes/menu-content.ts", import.meta.url),
];

export async function loadSharedRecipeLiteralBindings(collect) {
  let bindings = new Map();
  for (const source of sources) {
    const file = ts.createSourceFile(source.pathname, await readFile(source, "utf8"), ts.ScriptTarget.Latest, true);
    bindings = collect(file, bindings);
  }
  return bindings;
}
