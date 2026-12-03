import { readFile } from "node:fs/promises";
import path from "node:path";
import { formatOklch } from "../../packages/brand/color-precision.js";
import { assertCanonicalColorPrimitives } from "../sync-color-primitives.mjs";
import { assertFamilyColorPrimitives, systemColorFamily } from "../lib/color-family-policy.mjs";

/** Keep the primitive reference table on the same source as CSS and contracts. */
export async function renderPrimitiveColorCatalog(html, { repoRoot }) {
  const source = await readFile(path.join(repoRoot, "src/foundations/primitives/color/_oklch.scss"), "utf8");
  assertCanonicalColorPrimitives(source);
  assertFamilyColorPrimitives(source);
  const groups = new Map();
  for (const match of source.matchAll(/--([a-z][a-z0-9-]*)\s*:\s*oklch\((\d+)%\s+([\d.]+)\s+(\d+)(?:\s*\/\s*([\d.]+)%)?\);/g)) {
    const [, name, L, C, H, alpha] = match;
    const family = systemColorFamily(name) ?? name.split("-")[0];
    const color = { name, L: Number(L), C: Number(C), H: Number(H), ...(alpha == null ? {} : { alpha: Number(alpha) / 100 }) };
    if (!groups.has(family)) groups.set(family, []);
    groups.get(family).push(color);
  }
  const rows = [...groups].flatMap(([family, colors]) => colors.map((color, index) => {
    const heading = index === 0 ? `<th scope="rowgroup" rowspan="${colors.length}">${family[0].toUpperCase() + family.slice(1).replaceAll("-", " ")}</th>` : "";
    const tone = color.alpha == null ? String(color.L) : `${color.L} / ${color.alpha * 100}%`;
    const swatchClass = family === "white" ? "doc-tokens__swatch doc-tokens__swatch--white" : "doc-tokens__swatch";
    return `<tr id="${color.name}">${heading}<td><code>--${color.name}</code></td><td>${tone}</td><td class="color-primitive-table__swatch-cell"><span class="${swatchClass}" style="background: var(--${color.name});"></span></td><td><code>${formatOklch(color)}</code></td></tr>`;
  }));
  if (!html.includes("<!-- system-primitive-color-rows -->")) throw new Error("System Primitive catalog is missing its generated row marker.");
  return html.replace("<!-- system-primitive-color-rows -->", rows.join("\n"));
}
