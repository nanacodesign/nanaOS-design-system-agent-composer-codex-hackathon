#!/usr/bin/env node
// `npm run build:catalog-data` runs this one process: the catalog data
// generators in dependency order, then build-catalog-pages, which also writes
// the component pages. Each step is the main() of the script it names,
// imported only when its turn comes so it reads what the earlier steps wrote.

import path from "node:path";
import { pathToFileURL } from "node:url";
import { runSteps } from "./lib/run-steps.mjs";

const step = (name) => ({ name, run: async () => (await import(`./${name}.mjs`)).main() });

const CATALOG_DATA_STEPS = [
  step("build-catalog-pages"),
];

export async function main() {
  await runSteps(CATALOG_DATA_STEPS);
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) await main();
