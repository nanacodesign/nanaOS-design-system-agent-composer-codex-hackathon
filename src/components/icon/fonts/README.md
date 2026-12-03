# Material Symbols fonts

The full Material Symbols variable fonts, exactly as Google publishes them in
`google/material-design-icons` at the commit pinned in
`../icons.registry.json` (`source`), with each file's size and SHA-256. Every
copy is checked against that pin before use.

- `material-symbols-outlined.full.woff2`: the subsetter's input and the
  catalog browser's font. Never published. nanaOS draws Outlined only.
- `material-symbols.codepoints`: every glyph name in that font version. It
  validates names (`icon:add`, `nanaos-icons build`), feeds
  `catalog/assets/js/material-symbols-index.js`, and ships in the package.
- License: Apache-2.0, see `LICENSE.txt`. Guide:
  https://developers.google.com/fonts/docs/material_symbols

Move the pin with `npm run icons:source -- <commit>`, then run
`npm run icons:subset`. Products never receive these fonts in the package:
`nanaos-icons build` fetches the same pinned bytes into their
`node_modules/.cache/nanaos-icons/`.
