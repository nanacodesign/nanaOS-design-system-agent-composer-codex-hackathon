# nanaOS

A design system authored in code. One source produces the CSS, the Web
Components, the React wrappers and the JSON contracts that describe them.

- Components: Accordion, Binary Selector, Breadcrumb, Button, Calendar,
  Callout, Card, Card Grid, Checkbox, Chip, Combobox, Drawer, Dropdown Menu,
  Field, Hover Card, Icon, Input, List, Pagination, Popover, Progress, Radio,
  Select, Spinner, Switch, Table, Table of Contents, Tabs, Tag, Textarea,
  Toast, Toggle and Tooltip.
- Patterns: Carousel, Footer, Header, Lightbox, Search Dialog, Subscribe and
  Worksheet.
- Foundations: accessibility, base styles, colour and typography, as design
  tokens in CSS and in W3C Design Tokens JSON.

Website: https://nanaos.co

## Install

```sh
npm install nanaos
```

React is optional. The package declares React 18 or 19 as an optional peer
dependency, for the React wrappers only.

## Use

Load the stylesheet once, with the fonts if you want Geist and Geist Mono:

```js
import "nanaos/css";
import "nanaos/css/fonts";
```

Without a bundler, link `node_modules/nanaos/dist/nanaos.css` and
`node_modules/nanaos/dist/nanaos.fonts.css`. The stylesheet puts its rules in
cascade layers, from `nanaos.reset` to `nanaos.product`, so your own unlayered
styles win.

In React, each component has a typed wrapper:

```jsx
import { Button } from "nanaos/react";

export function SaveButton() {
  return <Button label="Save" />;
}
```

Without React, import the custom element and write its tag:

```js
import "nanaos/web-components/n-button";
```

```html
<n-button label="Save"></n-button>
```

## What the package contains

| Import | What it holds |
| --- | --- |
| `nanaos/css` | The full stylesheet. `nanaos/css/min` is the same, minified. |
| `nanaos/css/tokens`, `nanaos/css/reset`, `nanaos/css/fonts`, `nanaos/css/patterns` | One layer of the stylesheet each. |
| `nanaos/css/media-scrim` | A standalone overlay for images and video, set with `data-media-treatment="scrim"`, that dims media in the dark theme. |
| `nanaos/scss/*` | The SCSS sources. |
| `nanaos/react` | The React wrappers, with TypeScript declarations. |
| `nanaos/web-components/<tag>` | One module per custom element. |
| `nanaos/contracts/tokens` | The design tokens as W3C Design Tokens JSON. |
| `nanaos/contracts/components`, `nanaos/contracts/patterns` | Each component's and pattern's props, slots, states, tokens and examples. |
| `nanaos/contracts/constraints`, `nanaos/contracts/taxonomy`, `nanaos/contracts/recommendations`, `nanaos/contracts/motion`, `nanaos/contracts/media-scrim` | The design rules, the token naming taxonomy, which component or pattern fits an intent, the motion intents and the media scrim settings, as JSON. |
| `nanaos/schemas/schema`, `nanaos/schemas/patterns`, `nanaos/schemas/motion`, `nanaos/schemas/recommendations` | The JSON Schemas the contracts follow. |
| `nanaos/brand` | Colour parsing and the brand colour engine behind the `--brand-color-*` tokens. |

The package also installs two command-line tools. `nanaos-icons` builds and
checks the Material Symbols subset a project draws, and `nanaos-check-tokens`
flags product code that paints with colour primitives instead of semantic
tokens. Run either with `--help`.

## The catalog

The catalog documents every component and pattern, with a live playground and
the code for each example. To run it from this repository you need Node.js
(the version in `.nvmrc`) and, for the tests, Google Chrome:

```sh
npm ci
npm run build:package
npm run dev
```

Vite prints the local address. `npm run build:catalog-site` writes a static
copy to `generated/catalog-site/`; set `CATALOG_BASE` to the path it will be
served from, for example `CATALOG_BASE=/nanaOS-agentic-design-system/`.

## Repository layout

| Folder | What it holds |
| --- | --- |
| `src/` | The source: foundations (tokens), rules, capabilities, components and patterns. A component is a `*.recipe.ts` file and its SCSS. |
| `catalog/` | The catalog's pages, scripts and styles. |
| `scripts/` | The build, the audits and the tests. |
| `packages/` | The brand engine and the command-line tools, plus the React wrappers and Web Components the build writes. |
| `generated/` | The built stylesheet, contracts and registry the catalog reads. |
| `schemas/` | The JSON Schemas for the contracts. |
| `assets/` | The fonts and the placeholder media examples use. |

`npm run build:package` also writes `dist/`, `scss/`, `contracts/`, `fonts/`,
`icons/` and the other folders the package publishes.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to build, test and propose a
change, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for how we work together.
Report security issues as [SECURITY.md](SECURITY.md) describes, not in a
public issue. Every release is listed in [CHANGELOG.md](CHANGELOG.md).

## Licence

nanaOS is released under the [MIT License](LICENSE), © 2026 Nana Chon
([nanacodesign.com](https://nanacodesign.com)). The fonts, the icon font, the
bundled libraries and the brand marks it includes keep their own licences; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
