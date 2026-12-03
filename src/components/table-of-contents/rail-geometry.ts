/**
 * Pure geometry for the Table of Contents rail.
 *
 * Every input is a measured value in one coordinate space (viewport pixels
 * from getBoundingClientRect). Nothing here reads the DOM, so the same inputs
 * always produce the same placement and the invariants can be unit-tested.
 */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export type PanelPlacementInput = {
  /** r_i: centre Y of the explored rail tick. */
  railCenter: number;
  /** u_i: distance from the panel's top edge to the matching row centre, in unscrolled content coordinates. */
  rowOffset: number;
  /** P: the panel's natural (unconstrained) height. */
  panelHeight: number;
  /** V_top / V_bottom: the visible area the panel must stay inside. */
  visibleTop: number;
  visibleBottom: number;
  /** m: token-derived safety inset from the visible edges. */
  margin: number;
};

export type PanelPlacement = {
  /** Panel top edge, in the input coordinate space. */
  top: number;
  /** Rendered panel height; equals panelHeight unless the list overflows the visible area. */
  height: number;
  /** Content scroll offset inside the panel; 0 unless the list overflows. */
  scroll: number;
  /** True when P exceeds the available height and the list scrolls inside the visible area. */
  overflow: boolean;
  /** Which bound moved the panel away from its ideal alignment. */
  clamped: "none" | "top" | "bottom";
  /** panelTop + u_i - scroll - r_i: 0 means the row centre is level with the tick centre. */
  alignmentError: number;
};

/**
 * idealPanelTop(i) = r_i - u_i, clamped into [V_top + m, V_bottom - m - P].
 *
 * When P exceeds the available height the clamp bounds invert (min > max), so
 * that case is solved separately: the panel fills the available height and the
 * row alignment is recovered with the list's own scroll offset instead.
 */
export function solvePanelPlacement(input: PanelPlacementInput): PanelPlacement {
  const { railCenter, rowOffset, panelHeight, visibleTop, visibleBottom } = input;
  const span = Math.max(0, visibleBottom - visibleTop);
  // A tiny visible area cannot keep both insets; give the panel the space.
  const margin = clamp(input.margin, 0, span / 2);
  const available = span - margin * 2;
  const ideal = railCenter - rowOffset;

  if (panelHeight <= available) {
    const min = visibleTop + margin;
    const max = visibleBottom - margin - panelHeight;
    const top = clamp(ideal, min, max);
    return {
      top,
      height: panelHeight,
      scroll: 0,
      overflow: false,
      clamped: top > ideal ? "top" : top < ideal ? "bottom" : "none",
      alignmentError: top + rowOffset - railCenter,
    };
  }

  const top = visibleTop + margin;
  const height = Math.max(0, available);
  const scroll = clamp(rowOffset - (railCenter - top), 0, panelHeight - height);
  const aligned = rowOffset - (railCenter - top);
  return {
    top,
    height,
    scroll,
    overflow: true,
    clamped: scroll > aligned ? "top" : scroll < aligned ? "bottom" : "none",
    alignmentError: top + rowOffset - scroll - railCenter,
  };
}

/** Index of the centre nearest to y; ties resolve to the earlier item. */
export function nearestIndex(centers: readonly number[], y: number): number {
  let nearest = -1;
  let distance = Infinity;
  centers.forEach((center, index) => {
    const next = Math.abs(y - center);
    if (next < distance) {
      nearest = index;
      distance = next;
    }
  });
  return nearest;
}

export type SectionMeasurement = {
  id: string;
  /** Destination top edge minus its scroll-margin-top. */
  alignTop: number;
  /** Destination top edge, for visibility checks at the document end. */
  top: number;
};

export type CurrentSectionInput = {
  /** Destinations in document order. */
  sections: readonly SectionMeasurement[];
  /** Scrollport top plus scroll-padding-top: where native navigation lands a destination. */
  readingLine: number;
  /** Visible scrollport bounds. */
  visibleTop: number;
  visibleBottom: number;
  /** The scrollport cannot scroll any further toward the document end. */
  atEnd: boolean;
  /** The scrollport has a scroll range at all; a page that fits is never "scrolled to the end". */
  scrollable: boolean;
  /** The destination most recently requested by the reader (link activation or hash). */
  intentId?: string | null;
};

/** Sub-pixel scroll positions and rounding must not flip the current section. */
export const READING_LINE_TOLERANCE = 1;

/**
 * Select the section the reader is on from measured positions.
 *
 * 1. The current section is the last destination, in document order, whose
 *    aligned top has reached the reading line. Native anchor navigation lands
 *    a destination exactly there, so following a link makes it current.
 * 2. Before the first destination reaches the line, the first one is current.
 * 3. At the document end, later destinations may never reach the line. If
 *    the reader requested the reached section or a later one and it is
 *    visible, it is current; otherwise, when the page really scrolled to its
 *    end, the last visible destination is current, so the final section
 *    becomes reachable by scrolling alone. A page that fits in its
 *    scrollport keeps rule 1 unless the reader requested a destination.
 */
export function selectCurrentSection(input: CurrentSectionInput): string | null {
  const { sections, readingLine, visibleTop, visibleBottom, atEnd, scrollable, intentId } = input;
  if (!sections.length) return null;

  let current = sections[0].id;
  let reachedIndex = 0;
  sections.forEach((section, index) => {
    if (section.alignTop <= readingLine + READING_LINE_TOLERANCE) {
      current = section.id;
      reachedIndex = index;
    }
  });

  if (!atEnd) return current;

  const visible = (section: SectionMeasurement) => section.top < visibleBottom && section.top >= visibleTop - READING_LINE_TOLERANCE;
  // The reached section is a valid request too: following its link at the end
  // must not hand the current state to a later visible section.
  const requested = sections.slice(reachedIndex).find((section) => section.id === intentId);
  if (requested && visible(requested)) return requested.id;
  if (!scrollable) return current;
  const lastVisible = [...sections.slice(reachedIndex + 1)].reverse().find(visible);
  return lastVisible?.id ?? current;
}
