// Rebuilds the catalog while `npm run dev` serves it. A saved source file maps
// to the npm scripts that regenerate its outputs; the scripts run one at a
// time in dependency order, and the browser reloads once the queue is empty.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const ORDER = ["build:recipes", "contracts", "build:elements", "build:dev", "build:catalog", "build:catalog-data", "build:catalog-pages"];
const FULL = ["build:recipes", "contracts", "build:elements", "build:dev", "build:catalog", "build:catalog-data"];
const WATCHED = ["src", "scripts", "packages/brand", "brand.config.json"];
const REQUIRED = ["generated/dist/nanaos.css", "catalog/data/catalog-search.json", "packages/web-components/elements.js"];
// Generator outputs inside the Vite root. Vite must not reload on each write;
// the plugin reloads once when every step has finished.
export const GENERATED_GLOBS = [
  "**/catalog/data/**", "**/catalog/about/**", "**/catalog/components/**", "**/catalog/foundations/**",
  "**/catalog/patterns/**", "**/catalog/assets/css/catalog.css",
];

// A `.generated.scss` under src/ is written by build:dev itself; scheduling a
// rebuild for it would rerun build:dev forever, reloading the browser each time.
const IGNORED = /^(?:generated\/|packages\/web-components\/|catalog\/data\/|catalog\/(?:about|components|foundations|patterns)\/|src\/components\.d\.ts$)|\.contract\.json$|\.d\.ts$|\.generated\.scss$/;
const FOUNDATION = /^(?:src\/foundations\/.+\.(?:scss|json)|packages\/brand\/.+|brand\.config\.json|scripts\/(?:sync-color-primitives|build-motion-policy|generate-contracts)\.mjs|scripts\/lib\/(?:brand-.+|typography-.+|color-family-policy)\.mjs)$/;
const RECIPE = /^src\/(?:components|patterns)\/([^/]+)\/.+\.(?:recipe\.ts|guide\.json)$/;
const RUNTIME = /^src\/(?:components|capabilities)\/.+\.(?:ts|tsx|js|mjs)$/;
// A pattern runtime (its .mjs, or the shared pattern-element.ts) is bundled
// into its element, so the bundle rebuilds along with the catalog data.
const PATTERN_RUNTIME = /^src\/patterns\/.+\.(?:ts|js|mjs)$/;
// Modules build-recipes imports. The component page renderer
// (scripts/catalog/recipe-pages.mjs and recipe-pages/) matches CATALOG below.
const RECIPE_TOOLING = /^(?:scripts\/(?:build-recipes|build-container-style|audit-size-relations)\.mjs|scripts\/lib\/.+\.mjs)$/;
const CATALOG_DATA = /^(?:scripts\/build-catalog-data\.mjs|src\/patterns\/.+\.(?:json|mjs|js)|src\/catalog\/pages\/patterns\/.+\.js)$/;
const CATALOG = /^(?:src\/catalog\/.+|scripts\/catalog\/.+\.mjs|scripts\/build-catalog-pages\.mjs|src\/foundations\/.+\.preview\.html)$/;

export function stepsFor(relative) {
  if (IGNORED.test(relative)) return [];
  if (FOUNDATION.test(relative)) return ["contracts", "build:dev", "build:catalog", "build:catalog-pages"];
  const recipe = relative.match(RECIPE);
  // build:recipes writes the registry; build:catalog-pages renders the page from it.
  if (recipe) return [`build:recipes -- --slug ${recipe[1]}`, "contracts", "build:elements", "build:catalog-data", "build:catalog-pages"];
  if (RUNTIME.test(relative) || RECIPE_TOOLING.test(relative)) return ["build:recipes", "contracts", "build:elements", "build:catalog-data"];
  if (PATTERN_RUNTIME.test(relative)) return ["build:elements", "build:catalog-data"];
  if (/^src\/.+\.scss$/.test(relative)) return ["build:dev", "build:catalog"];
  if (/^catalog\/assets\/css\/.+\.scss$/.test(relative)) return ["build:catalog"];
  if (CATALOG_DATA.test(relative)) return ["build:catalog-data"];
  if (CATALOG.test(relative)) return ["build:catalog-pages"];
  return [];
}

// Dependency order; a full recipe build covers every per-slug build, and
// catalog data already rebuilds the catalog pages.
export function plan(steps) {
  const set = new Set(steps);
  if (set.has("build:recipes")) for (const step of set) if (step.startsWith("build:recipes -- ")) set.delete(step);
  if (set.has("build:catalog-data")) set.delete("build:catalog-pages");
  const rank = (step) => ORDER.indexOf(step.split(" ")[0]);
  return [...set].sort((a, b) => rank(a) - rank(b));
}

function run(step, cwd) {
  const [script, ...rest] = step.split(" ");
  return new Promise((resolve, reject) => {
    const child = spawn(npm, ["run", "--silent", script, ...rest], { cwd, stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${step} exited with code ${code}`))));
  });
}

export function createCatalogDevPlugin({ repoRoot }) {
  const pending = new Set();
  let server = null;
  let timer = null;
  let running = false;
  const logger = () => server?.config.logger ?? console;

  const drain = async () => {
    if (running || !pending.size) return;
    running = true;
    const steps = plan([...pending]);
    pending.clear();
    logger().info(`[catalog-dev] rebuild: ${steps.join(" → ")}`);
    try {
      for (const step of steps) await run(step, repoRoot);
      logger().info("[catalog-dev] rebuild finished");
      // Vite ignores the generated outputs (GENERATED_GLOBS), so it never
      // invalidates what it transformed from them: a rebuilt catalog.css
      // would reload as the stale copy until the server restarts.
      server?.moduleGraph.invalidateAll();
      server?.ws.send({ type: "full-reload" });
    } catch (error) {
      logger().error(`[catalog-dev] ${error.message}`);
    } finally {
      running = false;
      if (pending.size) drain();
    }
  };

  const schedule = (file) => {
    const relative = path.relative(repoRoot, file).split(path.sep).join("/");
    const steps = stepsFor(relative);
    if (!steps.length) return;
    for (const step of steps) pending.add(step);
    clearTimeout(timer);
    timer = setTimeout(drain, 150);
  };

  return {
    name: "nanaos-catalog-dev",
    async configureServer(viteServer) {
      server = viteServer;
      if (REQUIRED.some((file) => !existsSync(path.join(repoRoot, file)))) {
        logger().info("[catalog-dev] generated catalog is missing; building it once");
        for (const step of FULL) pending.add(step);
        await drain();
      }
      viteServer.watcher.add(WATCHED.map((entry) => path.join(repoRoot, entry)));
      viteServer.watcher.on("all", (event, file) => {
        if (event === "add" || event === "change" || event === "unlink") schedule(file);
      });
    },
  };
}
