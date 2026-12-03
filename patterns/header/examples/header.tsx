"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "nanaos/react/button";
import { Drawer } from "nanaos/react/drawer";
import { List } from "nanaos/react/list";
import { Tooltip } from "nanaos/react/tooltip";
import { mountHeaderBehavior } from "nanaos/patterns/header";

export interface HeaderDestination {
  href: string;
  label: string;
  current?: boolean;
}

export interface SiteHeaderProps {
  brand?: { name: string; href: string; logoSrc?: string; homeLabel?: string };
  destinations?: readonly HeaderDestination[];
  action?: { href: string; label: string };
  navigationLabel?: string;
  menuLabel?: string;
  closeLabel?: string;
  adaptiveContrast?: boolean;
}

const noDestinations: readonly HeaderDestination[] = [];

// This is product-owned composition code to copy, not a package React export.
// Load nanaos/css once in the app's global stylesheet entry.
export function SiteHeader({
  brand,
  destinations = noDestinations,
  action,
  navigationLabel = "Primary navigation",
  menuLabel = "Open navigation",
  closeLabel = "Close navigation",
  adaptiveContrast = false,
}: SiteHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const drawerId = `site-header-${useId()}`;
  const hasDestinations = destinations.length > 0;
  const hasAction = Boolean(action);
  const hasMenu = hasDestinations || hasAction;
  // Drawer relocates its slotted content into a portal. Replace the host when
  // its navigation structure changes so React never removes a relocated child.
  const drawerContentKey = JSON.stringify([destinations, action]);

  useEffect(() => {
    let active = true;
    let dispose = () => {};
    // Adapters register after hydration. Cancellation also covers Strict Mode
    // and a route unmount while definitions are still becoming available.
    const tags = hasMenu ? ["n-drawer", "n-tooltip", ...(hasDestinations ? ["n-list"] : []), ...(hasAction ? ["n-button"] : [])] : [];
    void Promise.all(tags.map(tag => customElements.whenDefined(tag))).then(() => {
      if (active && headerRef.current) dispose = mountHeaderBehavior(headerRef.current);
    });
    return () => {
      active = false;
      dispose();
    };
  }, [drawerContentKey, hasMenu, hasAction]);

  const links = destinations.map(destination => (
    <a
      key={destination.href}
      className="button button--transparent button--14 button--round"
      href={destination.href}
      aria-current={destination.current ? "page" : undefined}
    >
      <span className="button__label">{destination.label}</span>
    </a>
  ));

  // The menu Drawer is an 18 size region of touch rows.
  const rows = destinations.map(destination => (
    <a
      key={destination.href}
      className="list__item"
      href={destination.href}
      aria-current={destination.current ? "page" : undefined}
      data-header-disclosure-link=""
      data-drawer-close=""
    >
      <span className="list__item-label">{destination.label}</span>
    </a>
  ));

  return (
    <header
      ref={headerRef}
      className="header header--playground"
      data-nanaos-pattern="header"
      data-size="14"
      data-scroll="fixed"
      data-border="true"
      data-background={adaptiveContrast ? undefined : ""}
      data-adaptive-contrast={adaptiveContrast ? "" : undefined}
    >
      {brand && (
        <div className="header-playground__group" data-position="left">
          <a className="header__brand" href={brand.href} aria-label={brand.homeLabel ?? brand.name} data-mobile-placement="header">
            {brand.logoSrc && <img className="header__brand-mark" src={brand.logoSrc} alt="" aria-hidden="true" />}
            <span className="header__brand-name">{brand.name}</span>
          </a>
        </div>
      )}
      {hasDestinations && (
        <div className="header-playground__group" data-position="center">
          <nav className="header__nav" aria-label={navigationLabel} data-mobile-placement="menu" data-selection-indicator="block" data-shape="round">
            {links}
          </nav>
        </div>
      )}
      {hasMenu && (
        <div className="header-playground__group" data-position="right">
          {action && (
            <div className="header__actions" data-mobile-placement="menu">
              <Button as="a" href={action.href} surface="outlined" size="14" shape="round"><span className="button__label">{action.label}</span></Button>
            </div>
          )}
          <div className="header__disclosure" data-header-tablet-menu={hasDestinations ? "" : undefined} data-header-mobile-menu={action ? "" : undefined}>
            <Tooltip label={menuLabel} content={menuLabel} side="left">
              <button slot="trigger" className="button button--transparent button--14 button--round button--icon-only" type="button" aria-label={menuLabel} aria-controls={drawerId} aria-expanded="false" data-header-disclosure-trigger="">
                <span className="button__icon" aria-hidden="true"><span className="icon">menu</span></span>
              </button>
            </Tooltip>
          </div>
        </div>
      )}
      {hasMenu && (
        <Drawer key={drawerContentKey} id={drawerId} side="right" heading={navigationLabel} closeLabel={closeLabel} data-size-context="18" data-header-disclosure="">
          {hasDestinations && (
            <nav className="header-disclosure__nav" aria-label={navigationLabel} data-header-disclosure-owner={drawerId}>
              <List compact surface="transparent" dividerStyle="none" slots="label">{rows}</List>
            </nav>
          )}
          {action && (
            <div className="header-disclosure__actions" data-header-disclosure-owner={drawerId}>
              <Button as="a" href={action.href} surface="outlined" size="14" shape="round" data-header-disclosure-link="" data-drawer-close=""><span className="button__label">{action.label}</span></Button>
            </div>
          )}
        </Drawer>
      )}
    </header>
  );
}
