# Footer adoption examples

Footer is a composition pattern. Copy one example into your product; there is no
`Footer` export for this composition in the React component package. The
`SiteFooter` function in `footer.tsx` belongs to the consuming application.

Both examples draw the same thing: the **baseline** region alone, with a
copyright line and a menu.

```text
footer.footer[data-regions=baseline][data-baseline-layout=space-between][data-leading-divider=true]
└─ .footer__baseline
   ├─ .footer__baseline-slot[data-slot-type=text]      copy that is not a link
   │  └─ .footer__baseline-items > .footer__baseline-item.typography-label-14
   └─ nav.footer__baseline-slot[data-slot-type=link][aria-label]   the menu
      └─ .footer__baseline-items > a.button.button--link.button--14.button--rectangle
```

## React and Next.js

Copy `footer.tsx` beside your application components. Import the complete public
CSS bundle once from your app entry (for Next.js, `app/layout.tsx`):

```tsx
import "nanaos/css";
```

```tsx
import { SiteFooter } from "./footer";

export default function Layout({ children }) {
  return (
    <>
      <main>{children}</main>
      <SiteFooter
        copyright="© 2026 Your product"
        menu={[
          { href: "/privacy", label: "Privacy" },
          { href: "/terms", label: "Terms" },
          { href: "/contact", label: "Contact" },
        ]}
        menuLabel="Footer"
      />
    </>
  );
}
```

`SiteFooter` is plain markup. It has no `"use client"`, no effect and no
adapter, so a server component can render it and the footer reads right before
any script runs. An empty `menu` leaves the menu out.

## HTML

`footer.html` is a complete static document. Link the nanaOS stylesheet and
replace the copyright line and the links. No script is needed.

## Public boundaries

- A baseline slot is one content group. `data-slot-type` names what it holds:
  `text` for copy, `link` for navigation, `brand` and `icon` for identity. The
  slot owns the space around the group; `.footer__baseline-items` owns the
  space between its items.
- The menu is a `nav` with its own `aria-label`, in the page language. A page
  with a Header has two navigation landmarks, so each needs a different name.
- Menu links use Button's link surface through its public class API, at size
  14, so `href` and `aria-current="page"` stay on the real anchor. Footer
  recolors them: neutral at rest, `--action-primary-hover` on hover.
- `data-baseline-layout` aligns the slots: `start`, `end`, `center` or
  `space-between`. In a narrow footer the slots wrap in source order.
- `data-leading-divider="true"` draws the line above the footer. Add
  `data-background` when the footer should paint the default surface instead
  of letting the page show through.
- The footer is the `contentinfo` landmark: one per page, as the last part of a
  Page Frame.
- The Directory and Wordmark regions are separate compositions; add
  `directory` or `wordmark` to `data-regions` and author those regions before
  the baseline when the site needs them.

Verify both themes, 320px reflow, long and translated labels, and the two
navigation names with a screen reader in the consuming app.
