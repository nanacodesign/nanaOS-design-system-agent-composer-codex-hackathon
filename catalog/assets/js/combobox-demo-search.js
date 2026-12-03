/**
 * Catalog consumer for n-combobox's combobox-query-change event. The Combobox
 * never fetches; a catalog demo (Preview example, Playground stage, Live
 * Preview frame) plays the product's server: it sets loading, waits like a
 * network call, then replaces options with the records whose label holds the
 * query, the first PAGE of them.
 */
const toRecords = (pairs) => pairs.map(([value, label]) => ({ value, label }));

export const COMBOBOX_DEMO_RECORDS = Object.freeze({
  people: toRecords([
    ["p-102", "Grace Hopper"], ["p-118", "Hedy Lamarr"], ["p-127", "Alan Turing"], ["p-133", "Margaret Hamilton"],
    ["p-141", "Edsger Dijkstra"], ["p-156", "Barbara Liskov"], ["p-163", "Donald Knuth"], ["p-178", "Radia Perlman"],
    ["p-189", "Tim Berners-Lee"], ["p-204", "Ada Lovelace"], ["p-219", "Annie Easley"], ["p-226", "Linus Torvalds"],
    ["p-243", "Frances Allen"], ["p-258", "Dennis Ritchie"], ["p-267", "Adele Goldberg"], ["p-311", "Katherine Johnson"],
  ]),
  // The last two are never in the first page, so a selected one needs
  // selected-options to read by name.
  fruits: toRecords([
    ["apple", "Apple"], ["banana", "Banana"], ["orange", "Orange"], ["mango", "Mango"],
    ["pear", "Pear"], ["grape", "Grape"], ["peach", "Peach"], ["plum", "Plum"],
    ["kiwi", "Kiwi"], ["cherry", "Cherry"], ["apricot", "Apricot"], ["lime", "Lime"],
    ["lemon", "Lemon"], ["papaya", "Papaya"], ["watermelon", "Watermelon"], ["dragon-fruit", "Dragon fruit"],
  ]),
});

const PAGE = 6;
const DELAY = 700;
const timers = new WeakMap();

/** Answers one query for one host, as a server would, after DELAY. */
export function answerComboboxQuery(host, query, records, { onAnswer } = {}) {
  const view = host.ownerDocument?.defaultView ?? globalThis;
  view.clearTimeout(timers.get(host));
  host.loading = true;
  timers.set(host, view.setTimeout(() => {
    const needle = String(query ?? "").trim().toLowerCase();
    const found = records.filter((record) => record.label.toLowerCase().includes(needle));
    host.options = found.slice(0, PAGE);
    host.loading = false;
    onAnswer?.({ query, found: found.length, shown: Math.min(PAGE, found.length) });
  }, DELAY));
}

/** The records a host names in data-live-preview-search, or null. */
export function comboboxDemoRecords(host) {
  return COMBOBOX_DEMO_RECORDS[host?.getAttribute?.("data-live-preview-search") ?? ""] ?? null;
}
