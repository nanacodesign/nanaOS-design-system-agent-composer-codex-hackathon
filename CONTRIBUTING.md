# Contributing to nanaOS

Thank you for helping. This guide covers how to report a problem, how to set up
the repository and what a pull request needs before it can be merged. Everyone
who takes part agrees to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report a problem or propose a change

- **Bug:** open an issue with the bug report form. Say which component or
  pattern, what you expected, what happened, and the browser and version.
- **Idea:** open an issue with the feature request form before you write
  code, so we can agree on the shape of the change first.
- **Security issue:** do not open a public issue. Follow
  [SECURITY.md](SECURITY.md).

## Set up

You need:

- Node.js, the version in `.nvmrc`, and the npm that comes with it.
- Google Chrome. The browser tests and audits launch the installed Chrome
  through `playwright-core`; they do not download a browser.

Then:

```sh
npm ci
npm run build:package
npm run dev
```

`npm run dev` serves the catalog with Vite and prints its local address.

## Where things live

| Change | Edit |
| --- | --- |
| A component | `src/components/<name>/`: the `<name>.recipe.ts` file and its SCSS. |
| A pattern | `src/patterns/<name>/`. |
| A design token | `src/foundations/`. |
| A catalog page's own text | `src/catalog/pages/`. |
| The catalog's shell, scripts or styles | `catalog/assets/`. |
| The release notes | `CHANGELOG.md`. The catalog's Changelog page is built from it. |

The build writes the rest from these sources: the React wrappers in
`packages/react/`, the custom elements in `packages/web-components/`, the
contracts and the stylesheet in `generated/`, and the catalog pages marked
`AUTO-GENERATED`. Do not edit those files by hand. Run the build and commit
what it changes together with your source change.

## Before you open a pull request

Run the same checks as continuous integration, from a clean install:

```sh
npm ci
npm run build:package
npm run build:catalog-site
npm run audit
npm test
```

- `npm run audit` checks eight WCAG 2.2 success criteria across the source,
  colour contrast in both themes, that every `:has()` sits on the element its
  rule styles, and that a size inherited from `data-size-context` computes
  exactly what the same explicit `size` computes.
- `npm test` runs the brand engine, icon tool, script, React and React
  hydration tests.

All of them must pass. If a check fails for a reason your change did not
cause, say so in the pull request.

Continuous integration runs these checks on every pull request and on every
push to `main`. The public catalog is published only by a run on `main` in
which all of them passed, and it is the catalog that run built. A pull request
never publishes it.

## Pull requests

- Keep one change per pull request, and describe what it changes and why.
- For a visual change, add screenshots in the light and dark themes.
- Keep components accessible: `npm run audit:a11y` and
  `npm run audit:contrast` must pass, and a new interaction needs its keyboard
  behaviour and focus to work as the component's contract describes.
- Do not rename a published export, element tag, attribute, CSS class or
  token unless the pull request is about that rename. Products depend on
  those names.
- If the change is visible to people who use the package, say so. The
  maintainer adds it to `CHANGELOG.md` when the release is cut.

## Licence

By contributing, you agree that your contribution is released under the
[MIT License](LICENSE) that covers the project.
