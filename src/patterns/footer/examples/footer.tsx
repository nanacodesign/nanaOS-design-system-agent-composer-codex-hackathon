// A Footer baseline with a menu. This is product-owned composition code to
// copy, not a package React export. It is plain markup: no client boundary,
// no adapter and no effect, so it renders on a server and reads right before
// any script runs. Load nanaos/css once in the app's global
// stylesheet entry.

export interface FooterLink {
  href: string;
  label: string;
  /** Marks the link of the page being shown. */
  current?: boolean;
}

export interface SiteFooterProps {
  /** The copyright line, or any closing copy that is not a link. */
  copyright: string;
  /** The footer menu. Omit it, or pass none, and the slot is left out. */
  menu?: readonly FooterLink[];
  /** Names the menu's navigation landmark, in the page language. */
  menuLabel?: string;
  /** A second link group, such as social profiles, with its own name. */
  secondary?: readonly FooterLink[];
  secondaryLabel?: string;
  appearance?: "neutral" | "brand";
  /** How the slots share the row. They wrap in this order in a narrow footer. */
  baselineLayout?: "start" | "end" | "center" | "space-between";
  /** Draws the line above the footer. */
  leadingDivider?: boolean;
}

const noLinks: readonly FooterLink[] = [];

function LinkSlot({ label, links }: { label: string; links: readonly FooterLink[] }) {
  if (!links.length) return null;
  return (
    // The nav is the slot: it names the group and keeps the links together.
    <nav className="footer__baseline-slot" data-slot-type="link" aria-label={label}>
      <div className="footer__baseline-items">
        {links.map(link => (
          // Button's link surface through its public class API, so the href
          // and aria-current stay on the real anchor.
          <a
            key={`${link.href}:${link.label}`}
            className="button button--link button--14 button--rectangle"
            href={link.href}
            aria-current={link.current ? "page" : undefined}
          >
            <span className="button__label">{link.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}

export function SiteFooter({
  copyright,
  menu = noLinks,
  menuLabel = "Footer",
  secondary = noLinks,
  secondaryLabel = "Elsewhere",
  appearance = "neutral",
  baselineLayout = "space-between",
  leadingDivider = true,
}: SiteFooterProps) {
  return (
    <footer
      className="footer"
      data-appearance={appearance}
      data-regions="baseline"
      data-baseline-layout={baselineLayout}
      data-leading-divider={leadingDivider ? "true" : undefined}
    >
      <div className="footer__baseline">
        <div className="footer__baseline-slot" data-slot-type="text">
          <div className="footer__baseline-items">
            <span className="footer__baseline-item typography-label-14">{copyright}</span>
          </div>
        </div>
        <LinkSlot label={menuLabel} links={menu} />
        <LinkSlot label={secondaryLabel} links={secondary} />
      </div>
    </footer>
  );
}
