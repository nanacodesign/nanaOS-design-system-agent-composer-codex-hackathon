// =============================================================================
// Media progress
//
// A picture whose file is still being uploaded: it rests grey, and a 40
// Progress ring over its centre says how much has arrived. Media draws it
// through its progress prop: its caption is optional, so the ring may be the
// only thing that says how far the file is. Card has no ring; its words say
// it and its picture pulses (media-loading). The host greys its own
// picture; this module renders the ring and its plate (styles in
// _progress.scss). When the browser cannot draw the file yet, the product
// puts a Skeleton with shape="inherit" in the picture's place, and the ring
// stands over it.
// =============================================================================

import { html, nothing, type TemplateResult } from "lit";

/** The percentage a progress attribute names, from 0 to 100, or null for none. */
export function mediaProgressValue(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (text === "") return null;
  const number = Number(text);
  return Number.isFinite(number) ? String(Math.round(Math.min(100, Math.max(0, number)))) : null;
}

/** The ring over the picture, named by label (such as Uploading). */
export function renderMediaProgress(value: string | null, label: string): TemplateResult | typeof nothing {
  if (value === null) return nothing;
  return html`<div class="media-progress"><n-progress class="media-progress__ring" circular ring-size="40" value=${value} label=${label}></n-progress></div>`;
}
