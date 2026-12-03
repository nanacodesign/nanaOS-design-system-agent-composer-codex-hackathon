import '../../../packages/web-components/focus-source.js';

let allElements;
const pendingElements = new Map();

function defineElementTags(elements) {
  const tags = new Set(elements
    .filter(element => element.matches(':not(:defined)'))
    .map(element => element.localName)
    .filter(tag => tag.startsWith('n-')));
  return Promise.all([...tags].map(tag => {
    if (!pendingElements.has(tag)) {
      // A URL built at runtime against the document, not this module: a
      // bundler (the static catalog site) leaves it alone instead of expanding
      // the template into every element module, and it resolves the same from
      // a chunk or a page module at any depth. Dev serves /packages/ as well.
      pendingElements.set(tag, import(/* @vite-ignore */ new URL(`/packages/web-components/${tag}.js`, document.baseURI).href)
        .then(module => module.defineCustomElement())
        .catch(error => {
          pendingElements.delete(tag);
          throw error;
        }));
    }
    return pendingElements.get(tag);
  }));
}

export function registerCatalogPageElements() {
  return allElements ||= import('../../../packages/web-components/elements.js').catch(error => {
    allElements = null;
    throw error;
  });
}

// The catalog Sidebar and its header and footer controls define their own tags
// ahead of the library: elements.js defines nothing until every one of its
// modules has loaded, and the shell stays hidden until the Sidebar lays out.
export function registerCatalogShellElements(sidebar) {
  return defineElementTags([sidebar, ...sidebar.querySelectorAll(':scope > :not([slot="inset"]), :scope > :not([slot="inset"]) *')]);
}

// The Live Preview page shows only its Playground owner, laid out as a Sidebar
// around the configuration and the stage frame. That Sidebar and everything in
// it define their own tags ahead of the library for the same reason: the page
// stays hidden until they have rendered.
export function registerCatalogLiveElements(sidebar) {
  return defineElementTags([sidebar, ...sidebar.querySelectorAll(':not(:defined)')]);
}
