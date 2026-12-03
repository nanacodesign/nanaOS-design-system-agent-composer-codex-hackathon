# Changelog

Every release of the `nanaos` package is recorded here, newest first. Version
numbers follow [Semantic Versioning](https://semver.org/). The catalog's
Changelog page is built from this file.

## 1.0.0 - 2026-12-04

The first open-source release of nanaOS, under the MIT License.

### Components

33 components, each shipped as a custom element (`nanaos/web-components/<tag>`)
and as a React wrapper (`nanaos/react`):

- Accordion, Binary Selector, Breadcrumb, Button, Calendar, Callout, Card,
  Card Grid, Checkbox, Chip, Combobox, Drawer, Dropdown Menu, Field, Hover Card,
  Icon, Input, List, Pagination, Popover, Progress, Radio, Select, Spinner,
  Switch, Table, Table of Contents, Tabs, Tag, Textarea, Toast, Toggle, Tooltip.
- Button Group, Chip Group, Field Set, Radio Group and Toggle Group are
  documented on the page of their member component.

### Patterns

7 patterns that compose components into larger regions:

- Carousel, Footer, Header, Lightbox, Search Dialog, Subscribe, Worksheet.

### Foundations

- Accessibility, Base, Color (primitives and semantics) and Typography
  (primitives and semantics).
- Design tokens as CSS custom properties (`nanaos/css/tokens`) and as W3C
  Design Tokens JSON (`nanaos/contracts/tokens`).

### Package

- Stylesheets: `nanaos/css` (every layer, from `nanaos.reset` to
  `nanaos.patterns`), `nanaos/css/min`, `nanaos/css/tokens`,
  `nanaos/css/reset`, `nanaos/css/fonts`, `nanaos/css/patterns` and
  `nanaos/css/media-scrim`, plus the SCSS sources under `nanaos/scss/*`.
- JSON contracts for tokens, components, patterns, constraints, taxonomy,
  recommendations, motion and the media scrim (`nanaos/contracts/*`), with
  their JSON Schemas (`nanaos/schemas/*`).
- `nanaos/brand`: colour parsing and the brand colour engine behind the
  `--brand-color-*` tokens.
- Command-line tools: `nanaos-icons` builds and checks a project's Material
  Symbols subset, and `nanaos-check-tokens` flags product code that paints with
  colour primitives instead of semantic tokens.
- The Geist and Geist Mono fonts (`nanaos/css/fonts`), the Material Symbols
  Outlined subset the components draw, and placeholder media for examples
  (`nanaos/assets/placeholders/*`).
- The package also ships the elements these components and patterns render
  internally, such as `n-dialog` and `n-media`. They have no catalog page yet.
