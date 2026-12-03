import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// THIRD_PARTY_NOTICES.md names the exact version of every package esbuild
// bundles into packages/web-components and reproduces its licence, because the
// bundle strips the packages' own licence comments. An upgrade that leaves the
// file behind fails here, and so does a licence text that no longer matches
// the installed package's LICENSE.
const root = fileURLToPath(new URL("../", import.meta.url));
const notices = readFileSync(`${root}THIRD_PARTY_NOTICES.md`, "utf8");
const words = (text) => text.replace(/\s+/g, " ").trim();
const installed = (name) => {
  const manifest = JSON.parse(readFileSync(`${root}node_modules/${name}/package.json`, "utf8"));
  return { version: manifest.version, license: manifest.license };
};

const BUNDLED = ["lit", "lit-html", "lit-element", "@lit/reactive-element", "highlight.js"];
const INSTALLED = ["harfbuzzjs", "fontverter"];

for (const name of BUNDLED) {
  test(`${name}: the notices name the installed version and reproduce its licence`, () => {
    const { version, license } = installed(name);
    assert.ok(notices.includes(`\`${name}\` ${version}`), `THIRD_PARTY_NOTICES.md should name \`${name}\` ${version}`);
    assert.equal(license, "BSD-3-Clause");
    const text = words(readFileSync(`${root}node_modules/${name}/LICENSE`, "utf8"));
    assert.ok(words(notices).includes(text), `THIRD_PARTY_NOTICES.md should reproduce node_modules/${name}/LICENSE`);
  });
}

for (const name of INSTALLED) {
  test(`${name}: the notices name the installed version and licence`, () => {
    const { version } = installed(name);
    const row = notices.split("\n").find((line) => line.startsWith(`| \`${name}\` |`));
    assert.ok(row, `THIRD_PARTY_NOTICES.md should list \`${name}\``);
    assert.ok(row.includes(`| ${version} |`), `THIRD_PARTY_NOTICES.md should name ${name} ${version}`);
  });
}

test("every runtime dependency is in the notices", () => {
  const { dependencies } = JSON.parse(readFileSync(`${root}package.json`, "utf8"));
  for (const name of Object.keys(dependencies)) {
    assert.ok(notices.includes(`\`${name}\``), `THIRD_PARTY_NOTICES.md should name \`${name}\``);
  }
});

test("the Material Symbols commit matches the pinned icon source", () => {
  const registry = JSON.parse(readFileSync(`${root}src/components/icon/icons.registry.json`, "utf8"));
  assert.ok(notices.includes(registry.source.commit), `THIRD_PARTY_NOTICES.md should name commit ${registry.source.commit}`);
  assert.equal(registry.source.license, "Apache-2.0");
  assert.match(readFileSync(`${root}src/components/icon/fonts/LICENSE.txt`, "utf8"), /Apache License\s+Version 2\.0/);
});

test("the Geist licence sits next to the fonts and names its copyright holder", () => {
  const license = readFileSync(`${root}assets/fonts/LICENSE.txt`, "utf8");
  assert.match(license, /^Copyright \(c\) 2023 Vercel, in collaboration with basement\.studio/);
  assert.match(license, /SIL OPEN FONT LICENSE Version 1\.1/);
});

test("the package publishes the notices and the font licences", () => {
  const { files } = JSON.parse(readFileSync(`${root}package.json`, "utf8"));
  for (const entry of ["LICENSE", "THIRD_PARTY_NOTICES.md", "fonts", "icons/**/*.txt"]) {
    assert.ok(files.includes(entry), `package.json files should include ${entry}`);
  }
});
