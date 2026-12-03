# Header adoption examples

Header is a composition pattern. Copy one example into your product; there is no
`Header` export in the React component package. The `SiteHeader` function in
`header.tsx` belongs to the consuming application.

## React and Next.js

Copy `header.tsx` beside your application components. Import the complete public
CSS bundle once from your app entry (for Next.js, `app/layout.tsx`):

```tsx
import "nanaos/css";
```

Supply your identity and navigation at the product boundary:

```tsx
import { SiteHeader } from "./header";

const destinations = [
  { href: "/", label: "Overview", current: true },
  { href: "/docs", label: "Docs" },
];

export default function Page() {
  return (
    <>
      <SiteHeader
        brand={{ name: "Your product", href: "/", logoSrc: "/your-logo.svg" }}
        destinations={destinations}
        action={{ href: "/contact", label: "Contact" }}
        adaptiveContrast
      />
      <main>{/* Product content */}</main>
    </>
  );
}
```

The logo URL is optional and must reference your own asset. Brand, destinations,
and action are independently optional; omitting both destinations and action
also omits the Menu trigger and Drawer. The example already declares the client
boundary, waits for the component adapters to register, and disposes structural
behavior during effect cleanup. This also handles React Strict Mode and route
unmounts before registration finishes. Do not import
`nanaos/web-components/elements` from a React server layout;
the adapters register after hydration.

`adaptiveContrast` defaults to `false`. Enabling it maps to the pattern's
`data-adaptive-contrast` attribute and lets the page show through by omitting
the example's opaque Header background.

Keep the Drawer content key when adapting the example. Drawer portals its
slotted children, so a changed destination set replaces that Drawer host rather
than asking React to remove children that the Web Component has relocated.
Action text stays inside an authored label span so text updates preserve the
Button's rendered control.

## HTML

Use `header.html` as an HTML entry in a bundler that resolves installed package
imports, such as Vite. It imports public CSS, registers the Web Components, and
explicitly mounts Header behavior. Serve it through the bundler; opening the
file directly cannot resolve bare npm imports. Replace the placeholder identity,
destinations and action in both the bar and Drawer. Keep Drawer IDs unique.

For a client router, retain the disposer returned by `mountHeaderBehavior` and
call it before removing or replacing the Header. Remount after changing its
structural regions. The standalone example includes bundler HMR cleanup.

## Public boundaries

- The `header--playground` and `header-playground__group` class names are the
  supported grouped Header anatomy in the public pattern CSS. They do not
  require the catalog, its preview renderer, or any catalog stylesheet.
- Native destination anchors use Button's public class API so `aria-current`
  stays on the actual link. The native Menu button uses the same public API so
  `aria-controls` and the runtime's `aria-expanded` stay on the focusable control.
  Other controls use the existing Button, Tooltip, Drawer and List adapters.
- The menu Drawer is a page of touch rows. `data-size-context="18"`
  on the Drawer makes it an 18 region: its title reads Title 22 and the rows
  read 18 with no size of their own. Destinations are link rows of one List,
  compact, transparent, with no dividers. A setting you add is a row of a second List
  holding its icon and a Switch whose label names the setting in both states.
  Do not fill it with a Pane or a Navigation List.
- At the 700 container tier, destinations enter the Drawer. At the 400 tier,
  the action enters it too. The runtime mirrors this tier onto portaled Drawer
  content. Longer names, translated labels and extra actions still need QA in
  your product's available width; these thresholds describe this short example.
- Drawer owns modal focus, Escape, dismissal and scroll locking. Header returns
  focus to the active trigger and synchronizes its expanded state. Navigation
  links use `data-drawer-close`, including when Drawer content is portaled.
- Theme, audience, search, session state and keyboard shortcuts are optional
  product behavior. Add those only when needed, using their public component or
  pattern APIs and real product state. No tenant identity or command is supplied
  by this example.

Verify both themes, 320px reflow, a tablet width, desktop, menu keyboard behavior,
route cleanup, translated labels and reduced motion in the consuming app.
