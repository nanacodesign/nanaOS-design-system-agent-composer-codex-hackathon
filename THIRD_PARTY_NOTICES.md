# Third-party notices

nanaOS is released under the MIT License (see `LICENSE`). The repository and
the `nanaos` npm package also contain third-party software, fonts and marks,
each under its own licence. This file names each one, where it is and its
licence. Where a licence asks for its text to travel with the work, the text
is reproduced below or sits next to the files.

## Bundled into the Web Components

`packages/web-components/*.js` are built with esbuild, which bundles the
packages below into those modules and removes their licence comments. Their
licences are reproduced here in full. The versions are the ones in
`package-lock.json` for this release; `scripts/third-party-notices.test.mjs`
fails when an installed version no longer matches this list.

### Lit

- Packages: `lit` 3.3.3, `lit-html` 3.3.3, `lit-element` 4.2.2,
  `@lit/reactive-element` 2.1.2
- Source: https://github.com/lit/lit
- Used by: every custom element in `nanaos/web-components`.
- Licence: BSD-3-Clause, as follows.

```text
BSD 3-Clause License

Copyright (c) 2017 Google LLC. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### highlight.js

- Package: `highlight.js` 11.11.1
- Source: https://github.com/highlightjs/highlight.js
- Used by: `n-code`, to highlight code samples.
- Licence: BSD-3-Clause, as follows.

```text
BSD 3-Clause License

Copyright (c) 2006, Ivan Sagalaev.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Installed with the package, not bundled

npm installs these dependencies next to `nanaos`, each with its own licence
file. They are listed here so the whole set is in one place.

| Package | Version | Licence | Used by |
| --- | --- | --- | --- |
| `lit` | 3.3.3 | BSD-3-Clause | Declared as a dependency as well as bundled (above). |
| `highlight.js` | 11.11.1 | BSD-3-Clause | Declared as a dependency as well as bundled (above). |
| `harfbuzzjs` | 0.10.3 | MIT, with parts under Apache-2.0 (see its `LICENSE`) | `nanaos-icons`, to subset the icon font. |
| `fontverter` | 2.0.0 | BSD-3-Clause | `nanaos-icons`, to convert the font between WOFF2 and TrueType. |

## Fonts

### Geist and Geist Mono

- Files: `assets/fonts/*.woff2` in the repository; `fonts/*.woff2` in the
  package, loaded by `nanaos/css/fonts`.
- Copyright (c) 2023 Vercel, in collaboration with basement.studio.
- Source: https://github.com/vercel/geist-font
- Licence: SIL Open Font License 1.1. The full text is in
  `assets/fonts/LICENSE.txt` (`fonts/LICENSE.txt` in the package), copied
  unchanged from `LICENSE.txt` in that repository.

### Material Symbols

- Files: `src/components/icon/fonts/` in the repository (the full Outlined
  variable font, which the catalog uses and the package does not ship);
  `icons/material-symbols/fonts/` in the package (the Outlined subset the
  components draw, and the codepoints list).
- Source: https://github.com/google/material-design-icons at commit
  `10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7` (23 October 2026). The commit and
  each file's SHA-256 are pinned in `src/components/icon/icons.registry.json`.
- Licence: Apache License 2.0. The full text is in `LICENSE.txt` next to the
  font files, in the repository and in the package.

## Brand marks

`icons/brands/` in the package (from `catalog/assets/icons/` in the
repository) holds the GitHub mark, the LinkedIn "in" mark, the Instagram glyph
and the Threads logo, which the Footer pattern's examples use for social
links. They are trademarks of GitHub, Inc., LinkedIn Corporation and Meta
Platforms, Inc. respectively. The MIT License of nanaOS does not cover them;
use them as each owner's brand guidelines allow.
