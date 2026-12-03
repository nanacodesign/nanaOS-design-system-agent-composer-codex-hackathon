// Components and Patterns that ship in the package but have no catalog page of
// their own. Each one is here because a documented component or pattern needs
// it: its implementation renders it, or an example on its catalog page does.
// The catalog builds no page for these, the navigation lists none of them, and
// no catalog link may point at one.
export const UNDOCUMENTED_UNITS = new Map([
  // Components
  ["avatar", "examples on the Chip, Drawer, List and Popover pages"],
  ["code", "code samples on every catalog page (n-code)"],
  ["collapsible", "examples on the Header and Footer pages"],
  ["date-input", "examples on the Field and Popover pages"],
  ["dialog", "List, Table, Radio Group and Worksheet render n-dialog for their reorder dialog"],
  ["divider", "examples on the Drawer, Header and Search Dialog pages; Selection List renders n-divider"],
  ["empty", "examples on the Table and Search Dialog pages"],
  ["media", "Hover Card renders n-media"],
  ["navigation-list", "the catalog navigation and the Drawer and Popover examples"],
  ["pane", "the catalog shell and the Drawer and Popover examples"],
  ["pane-trigger", "the catalog shell; Sidebar renders n-pane-trigger"],
  ["price", "an example on the Card page"],
  ["prompt-input", "examples on the Dropdown Menu and Popover pages"],
  ["range-mark", "an example on the Typography foundation page"],
  ["resize-frame", "examples on the Table and Toggle pages"],
  ["scroll-area", "the catalog shell; Selection List renders n-scroll-area"],
  ["skeleton", "examples on the Card and Search Dialog pages"],
  ["slider", "an example on the Popover page"],
  ["time-input", "examples on the Field page"],
  ["toolbar", "an example on the Popover page"],
  // Patterns
  ["configuration", "the Playground configuration panel on every component and pattern page"],
  ["content-blocks", "Content Layout renders its blocks"],
  ["content-layout", "the article layout of every catalog page and the Table of Contents example"],
  ["form", "the 720 Drawer example renders n-form"],
  ["gallery", "the Card Grid live preview (content-layout-playground-renderer.mjs) renders it"],
  ["playground", "the Playground on every component and pattern page"],
  ["search", "Selection List imports search.mjs"],
  ["selection-list", "an example on the Popover page"],
  ["sidebar", "the catalog shell sidebar"],
]);

export const hasCatalogPage = (slug) => !UNDOCUMENTED_UNITS.has(slug);
