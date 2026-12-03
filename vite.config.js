import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { defineConfig } from 'vite';
import { createCatalogDevPlugin, GENERATED_GLOBS } from './scripts/catalog/catalog-dev.mjs';

const REPO_ROOT = process.cwd();
const CATALOG_STATIC_PREFIXES = [
  '/catalog/preview/',
  '/generated/dist/',
  '/generated/fonts/',
  '/generated/contracts/',
  '/packages/web-components/',
  '/packages/brand/',
  '/assets/fonts/',
  '/assets/placeholders/',
  '/src/catalog/pages/',
  '/src/capabilities/text-composition-size.mjs',
  '/src/capabilities/matching.mjs',
  '/src/capabilities/motion/timing.mjs',
  '/src/capabilities/motion/policy-values.mjs',
  '/src/capabilities/motion/transitions/',
  '/src/capabilities/interaction/date-time.mjs',
  '/src/capabilities/interaction/pointer-state/',
  '/src/capabilities/interaction/reorder-handle/reorder-handle.js',
  '/src/components/field-set/field-set.contract.json',
  '/src/components/media/media.mjs',
  '/src/patterns/',
  '/src/foundations/semantics/typography/text-composition/',
  '/src/components/icon/fonts/',
  '/src/components/icon/icons.registry.json',
];
const SOURCE_PREVIEW_PATH = /^\/src\/.*\.preview\.html$/;
const DEV_SCSS_IMPORT_BLOCK = /<script\b(?=[^>]*\btype=["']module["'])[^>]*>\s*(?:if\s*\(\s*window\.location\.protocol\s*!==\s*["']file:["']\s*\)\s*{\s*)?(?:import\s+["'](?:\.\.\/)+index\.scss["']|import\s*\(\s*["'](?:\.\.\/)+index\.scss["']\s*\))\s*;?\s*(?:}\s*)?<\/script>/gi;
const DEV_RELATIVE_JS_IMPORT_BLOCK = /<script\b(?=[^>]*\btype=["']module["'])[^>]*>\s*(?:if\s*\(\s*window\.location\.protocol\s*!==\s*["']file:["']\s*\)\s*{\s*)?import\s*\(\s*(["'])(\.{1,2}\/[^"']+\.js)\1\s*\)\s*;?\s*(?:}\s*)?<\/script>/gi;
const DEV_RELATIVE_JS_SRC_BLOCK = /<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=(["'])(\.{1,2}\/[^"']+\.js)\1)[^>]*>\s*<\/script>/gi;
const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};
const isInsideRepo = (filePath) => filePath === REPO_ROOT || filePath.startsWith(`${REPO_ROOT}${sep}`);

const toViteFsPath = (filePath) => `/@fs${filePath.split(sep).join('/')}`;

const encodeEditorPath = (filePath) => filePath
  .split(sep)
  .map(encodeURIComponent)
  .join('/');

const toVsCodeFileUrl = (filePath, line = 1, column = 1) => {
  const encodedPath = encodeEditorPath(filePath);
  const prefix = encodedPath.startsWith('/') ? 'vscode://file' : 'vscode://file/';
  return `${prefix}${encodedPath}:${line}:${column}`;
};

const catalogPreviewLinkHtml = (readMoreLink) => {
  const href = readMoreLink.match(/\bhref=(["'])(.*?)\1/i)?.[2] ?? '#';

  return `<n-button class="foundation-read-more" as="a" surface="outlined" size="16" shape="round" icon="start" href="${href}" aria-label="Open catalog page"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">menu_book</span></span><span class="button__label">Catalog</span></n-button>`;
};

const sourcePreviewLinkHtml = (filePath) => {
  const sourcePath = relative(REPO_ROOT, filePath).split(sep).join('/');
  const href = toVsCodeFileUrl(filePath);

  return `<n-button class="foundation-code-source" as="a" surface="outlined" size="16" shape="round" icon="start" href="${href}" aria-label="Open ${sourcePath} in VS Code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">code</span></span><span class="button__label">Code</span></n-button>`;
};

const injectSourcePreviewLink = (source, filePath) => {
  if (source.includes('foundation-code-source')) {
    return source;
  }

  return source.replace(
    /(<div\s+class=["']header-text["']>\s*<h1\b[\s\S]*?<\/h1>\s*)(<(a|n-button)\b[^>]*\bfoundation-read-more\b[\s\S]*?<\/\3>)(\s*<\/div>)/i,
    (_match, before, readMoreLink, _tagName, after) => `${before}<div class="foundation-header__links">\n        ${catalogPreviewLinkHtml(readMoreLink)}\n        ${sourcePreviewLinkHtml(filePath)}\n      </div>${after}`,
  );
};

const prepareSourcePreviewHtml = (source, filePath) =>
  injectSourcePreviewLink(source, filePath)
    .replace(DEV_SCSS_IMPORT_BLOCK, '')
    .replace(
      DEV_RELATIVE_JS_IMPORT_BLOCK,
      (_block, _quote, src) => `<script type="module" src="${toViteFsPath(resolve(dirname(filePath), src))}"></script>`,
    )
    .replace(
      DEV_RELATIVE_JS_SRC_BLOCK,
      (_block, _quote, src) => `<script type="module" src="${toViteFsPath(resolve(dirname(filePath), src))}"></script>`,
    );

const servedFileExists = async (file) => (await stat(file)).isFile();

function createRepoStaticPlugin() {
  return {
    name: 'nanaos-repo-static',
    resolveId(source) {
      const pathname = source.split('?')[0];
      if (!/\.m?js$/.test(pathname) || !CATALOG_STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;
      const filePath = resolve(REPO_ROOT, `.${decodeURIComponent(pathname)}`);
      return isInsideRepo(filePath) ? `${filePath}${source.slice(pathname.length)}` : null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        if (!SOURCE_PREVIEW_PATH.test(url.pathname)) {
          next();
          return;
        }

        const filePath = resolve(REPO_ROOT, `.${decodeURIComponent(url.pathname)}`);
        if (!isInsideRepo(filePath)) {
          next();
          return;
        }

        try {
          if (!await servedFileExists(filePath)) {
            next();
            return;
          }

          const source = (await readFile(filePath)).toString('utf8');
          if (url.searchParams.has('raw')) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
            res.end(`export default ${JSON.stringify(source)};\n`);
            return;
          }

          const html = await server.transformIndexHtml(
            url.pathname,
            prepareSourcePreviewHtml(source, filePath),
          );
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(html);
        } catch {
          next();
        }
      });

      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        if (
          !url.pathname.startsWith('/catalog/') ||
          CATALOG_STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
        ) {
          next();
          return;
        }

        url.pathname = url.pathname.replace(/^\/catalog/, '') || '/';
        res.statusCode = 302;
        res.setHeader('Location', `${url.pathname}${url.search}${url.hash}`);
        res.end();
      });

      server.middlewares.use(async (req, res, next) => {
        const pathname = new URL(req.url || '/', 'http://localhost').pathname;
        if (!CATALOG_STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
          next();
          return;
        }

        const filePath = resolve(REPO_ROOT, `.${decodeURIComponent(pathname)}`);
        if (!isInsideRepo(filePath)) {
          next();
          return;
        }

        try {
          if (!await servedFileExists(filePath)) {
            next();
            return;
          }

          const content = await readFile(filePath);
          res.statusCode = 200;
          res.setHeader('Content-Type', CONTENT_TYPES[extname(filePath)] || 'application/octet-stream');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(content);
        } catch {
          next();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    createCatalogDevPlugin({ repoRoot: REPO_ROOT }),
    createRepoStaticPlugin(),
  ],
  root: 'catalog',
  server: {
    watch: {
      ignored: ['**/.git/**', '**/node_modules/**', ...GENERATED_GLOBS],
    },
  },
});
