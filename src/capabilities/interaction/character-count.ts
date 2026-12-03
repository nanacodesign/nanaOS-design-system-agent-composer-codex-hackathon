// =============================================================================
// Character count capability — the counter a text field draws for itself.
//
// Characters are counted the way a person counts them: one per grapheme
// cluster, so an emoji, a flag, or a letter with combining marks is one. The
// limit is advisory: text may pass it, and the counter says so. A native
// maxlength is never the counter's limit.
//
// The visible count changes with every keystroke and is hidden from assistive
// technology. Assistive technology gets one sentence instead: as the field's
// description when it takes focus, and through a polite status that speaks
// only once typing pauses near or past the limit.
// =============================================================================

export type CharacterCounterState = "under" | "near" | "over";

/** The share of the limit from which the counter reads as near. */
const NEAR_SHARE = 0.9;
/** How long typing rests before the polite status speaks. */
const ANNOUNCE_AFTER_MS = 1000;

// Intl.Segmenter is newer than the TypeScript library this package targets.
type GraphemeSegmenter = { segment(text: string): Iterable<{ segment: string }> };
type GraphemeSegmenterConstructor = new (locale?: string, options?: { granularity: "grapheme" }) => GraphemeSegmenter;

let segmenter: GraphemeSegmenter | null | undefined;

function graphemeSegmenter() {
  if (segmenter === undefined) {
    const Segmenter = typeof Intl === "undefined" ? undefined : (Intl as unknown as { Segmenter?: GraphemeSegmenterConstructor }).Segmenter;
    segmenter = typeof Segmenter === "function" ? new Segmenter(undefined, { granularity: "grapheme" }) : null;
  }
  return segmenter;
}

/** Split a displayed label without cutting through a grapheme cluster. */
export function splitCharacters(text: string): string[] {
  const segments = graphemeSegmenter()?.segment(text);
  return segments ? Array.from(segments, part => part.segment) : Array.from(text);
}

/** Grapheme clusters in the text; code points where Intl.Segmenter is missing. */
export function countCharacters(text: string): number {
  if (!text) return 0;
  const segments = graphemeSegmenter()?.segment(text);
  if (!segments) return Array.from(text).length;
  let count = 0;
  for (const _segment of segments) count += 1;
  return count;
}

/** The limit the counter measures against, counterLimit; 0 while it is unset: no counter. */
export function characterLimit(counterLimit: unknown): number {
  const limit = Math.floor(Number(counterLimit));
  return Number.isFinite(limit) && limit > 0 ? limit : 0;
}

/** under, near (the last tenth of the limit, the limit included) or over (past it). */
export function characterCounterState(count: number, limit: number): CharacterCounterState {
  if (limit <= 0) return "under";
  if (count > limit) return "over";
  return count >= Math.ceil(limit * NEAR_SHARE) ? "near" : "under";
}

function formatter(lang: string | undefined): Intl.NumberFormat | null {
  try {
    return new Intl.NumberFormat(lang || undefined);
  } catch {
    return null;
  }
}

/** The visible text, the count and its limit: "12/280", in the language's digits. */
export function characterCounterText(count: number, limit: number, lang?: string): string {
  const format = formatter(lang);
  const write = (value: number) => format?.format(value) ?? String(value);
  return `${write(count)}/${write(limit)}`;
}

/** The sentence for assistive technology: {count} and {limit} in the template are replaced. */
export function characterCounterLabel(template: string, count: number, limit: number, lang?: string): string {
  const format = formatter(lang);
  const write = (value: number) => format?.format(value) ?? String(value);
  return template.split("{count}").join(write(count)).split("{limit}").join(write(limit));
}

export type CharacterCounterAnnouncer = {
  /** Say where the count stands, once typing rests, while it is near or past the limit. */
  update(state: CharacterCounterState, sentence: string): void;
  release(): void;
};

/**
 * The polite status behind a counter. It stays silent under the limit's last
 * tenth and never speaks per keystroke: near or past the limit it writes the
 * sentence once typing has rested, and clears it when the text is back under.
 */
export function createCharacterCounterAnnouncer(write: (text: string) => void): CharacterCounterAnnouncer {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let spoken = "";
  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  return {
    update(state, sentence): void {
      cancel();
      if (state === "under") {
        if (spoken) write((spoken = ""));
        return;
      }
      if (sentence === spoken) return;
      timer = setTimeout(() => {
        timer = undefined;
        write((spoken = sentence));
      }, ANNOUNCE_AFTER_MS);
    },
    release: cancel,
  };
}
