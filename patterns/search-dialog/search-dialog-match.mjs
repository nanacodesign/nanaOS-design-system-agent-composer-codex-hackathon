// Headless matching for Search Dialog results: one index, three match modes,
// typo tolerance by word length, and a "Did you mean" correction. Pure module:
// no document or window access, so a host can index any data it owns.

export const SEARCH_MATCH_MODES = Object.freeze(['fuzzy', 'prefix', 'exact']);

// A query word of 4+ letters tolerates one typo, 8+ letters two (Algolia's
// minWordSizefor1Typo / minWordSizefor2Typos defaults).
const TYPO_LENGTHS = {one: 4, two: 8};
// Endings a query may add or drop: card/cards, feature/featured.
const WORD_ENDINGS = ['s', 'es', 'd', 'ed', 'ing', 'er', 'ers'];
const WORD = /[\p{L}\p{N}]+/gu;
const CAMEL = /(?<=\p{Ll})(?=\p{Lu})/u;
const TERM_CACHE_LIMIT = 256;

// Case and accents fold away (Ä → a); ASCII skips Unicode normalization.
const fold = word => (/^[\x00-\x7f]*$/.test(word) ? word.toLowerCase() : word.normalize('NFKD').replace(/\p{M}/gu, '').normalize('NFC').toLowerCase());

/** Words with source offsets; camelCase runs also index their joined form. */
export function searchWords(text) {
  const words = [];
  for (const match of String(text ?? '').matchAll(WORD)) {
    const parts = match[0].split(CAMEL);
    let start = match.index;
    for (const part of parts) {
      words.push({word: fold(part), start, end: start + part.length});
      start += part.length;
    }
    if (parts.length > 1) words.push({word: fold(match[0]), start: match.index, end: start, joined: true});
  }
  return words;
}

const unjoinedWords = text => searchWords(text).filter(entry => !entry.joined).map(entry => entry.word);

// Quoted text is an exact phrase in every mode; other words follow the mode.
function parseQuery(query) {
  const phrases = [];
  const loose = String(query ?? '').replace(/"([^"]*)"?/g, (_, inner) => {
    const words = unjoinedWords(inner);
    if (words.length) phrases.push(words);
    return ' ';
  });
  const seen = new Set();
  const terms = [];
  const add = (word, exact) => {
    const key = `${exact ? '=' : ''}${word}`;
    if (seen.has(key)) return;
    seen.add(key);
    terms.push({word, exact});
  };
  phrases.forEach(words => words.forEach(word => add(word, true)));
  unjoinedWords(loose).forEach(word => add(word, false));
  return {terms, phrases, text: terms.map(term => term.word).join(' ')};
}

const allowedTypos = word => (word.length >= TYPO_LENGTHS.two ? 2 : word.length >= TYPO_LENGTHS.one ? 1 : 0);

// Optimal string alignment distance (Damerau-Levenshtein without repeated
// edits), abandoned as soon as every path exceeds max.
function typoDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = null;
  let previous = Array.from({length: b.length + 1}, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      if (before && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, before[j - 2] + 1);
      current[j] = value;
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) return max + 1;
    before = previous;
    previous = current;
  }
  return previous[b.length];
}

// How one query word meets one indexed word. Quality runs 0-1; typo kinds
// only run when the caller enables them for this term.
function matchWord(term, word, mode, typos) {
  if (word === term) return {kind: 'exact', quality: 1};
  if (mode === 'exact') return null;
  if (word.startsWith(term)) {
    if (WORD_ENDINGS.includes(word.slice(term.length)) && term.length >= 4) return {kind: 'form', quality: 0.9};
    return {kind: 'prefix', quality: 0.72 + 0.18 * (term.length / word.length)};
  }
  if (term.startsWith(word) && word.length >= 3 && WORD_ENDINGS.includes(term.slice(word.length))) return {kind: 'form', quality: 0.9};
  if (mode !== 'fuzzy') return null;
  if (term.length >= 3) {
    const at = word.indexOf(term);
    if (at > 0) return {kind: 'substring', quality: 0.3 + 0.03 * Math.min(term.length, 10), at};
  }
  if (!typos) return null;
  const max = allowedTypos(term);
  const whole = typoDistance(term, word, max);
  if (whole <= max) return {kind: 'typo', quality: whole === 1 ? 0.6 : 0.42, distance: whole};
  if (word.length > term.length) {
    const head = Math.min(typoDistance(term, word.slice(0, term.length), max), typoDistance(term, word.slice(0, term.length + 1), max));
    if (head <= max) return {kind: 'typo', quality: head === 1 ? 0.5 : 0.35, distance: head, prefix: true};
  }
  return null;
}

// The name field also matches a word's letters in order (cmdk / fzf): the
// first letter starts a word, later letters continue it, jump inside it, or
// start a later word. Feature Card answers fc, feat card, featurecard; Card
// answers cr.
function nameLayout(text) {
  const words = searchWords(text).filter(entry => !entry.joined && entry.word);
  let letters = '';
  const wordOf = [];
  const starts = [];
  const offsets = [];
  words.forEach((entry, index) => {
    for (let i = 0; i < entry.word.length; i += 1) {
      wordOf.push(index);
      starts.push(i === 0);
      offsets.push(Math.min(entry.start + i, entry.end - 1));
    }
    letters += entry.word;
  });
  return {letters, wordOf, starts, offsets, words};
}

function matchLetters(term, layout) {
  const {letters, wordOf, starts} = layout;
  if (term.length < 2 || term.length > 32 || !letters || letters.length >= 4095) return null;
  let cursor = -1;
  for (const char of term) {
    cursor = letters.indexOf(char, cursor + 1);
    if (cursor < 0) return null;
  }
  const memo = new Map();
  const best = (i, previous) => {
    if (i === term.length) return {score: 0, positions: []};
    const key = i * 4096 + previous + 1;
    if (memo.has(key)) return memo.get(key);
    const char = term[i];
    const options = [];
    // Gains: a word start 3 (2.8 after skipped leading words, less per word
    // skipped between letters), a continued letter 2.5, a jump inside the
    // word 1 minus 0.3 per skipped letter.
    if (previous < 0) {
      for (let at = 0; at < letters.length; at += 1) if (starts[at] && letters[at] === char) options.push([at, wordOf[at] ? 2.8 : 3]);
    } else {
      const next = previous + 1;
      if (next < letters.length && letters[next] === char && wordOf[next] === wordOf[previous]) options.push([next, 2.5]);
      for (let at = next + 1; at < letters.length && wordOf[at] === wordOf[previous]; at += 1) {
        if (letters[at] === char) { options.push([at, Math.max(0.2, 1 - 0.3 * (at - next))]); break; }
      }
      for (let at = next; at < letters.length; at += 1) {
        if (starts[at] && letters[at] === char) { options.push([at, Math.max(1.5, 3 - 0.5 * (wordOf[at] - wordOf[previous] - 1))]); break; }
      }
    }
    let result = null;
    for (const [at, gain] of options) {
      const rest = best(i + 1, at);
      if (rest && (!result || gain + rest.score > result.score)) result = {score: gain + rest.score, positions: [at, ...rest.positions]};
    }
    memo.set(key, result);
    return result;
  };
  const found = best(0, -1);
  if (!found) return null;
  const touched = new Set(found.positions.map(at => wordOf[at]));
  const span = [...touched].reduce((sum, index) => sum + layout.words[index].word.length, 0);
  // Covering more of the touched words ranks higher: cr prefers Card to Carousel.
  const quality = (0.3 + 0.55 * (found.score / (3 * term.length))) * (0.8 + 0.2 * (term.length / span));
  return {kind: 'letters', quality, positions: found.positions};
}

function fieldText(value) {
  if (value == null) return '';
  return Array.isArray(value) ? value.filter(part => part != null).join(' ') : String(value);
}

/**
 * Index host-owned items once, then search them as the query changes.
 * fields maps item keys to weights in ranking order; the first key is the
 * name field (a title or label) and also matches letters in order. The order
 * is the ranking: a result found in an earlier field leads.
 */
export function createSearchIndex(items = [], {fields = {title: 1}} = {}) {
  const fieldNames = Object.keys(fields);
  const weights = fieldNames.map(name => Number(fields[name]) || 0);
  const vocabulary = new Map();
  const docs = [...items].map((item, order) => {
    const texts = fieldNames.map(name => fieldText(item?.[name]));
    const folded = texts.map((text, field) => {
      const counts = new Map();
      // The first word index each word holds in this field; a camelCase run
      // sits where its first part does.
      const first = new Map();
      const unjoined = [];
      const at = new Map();
      for (const {word, start, joined} of searchWords(text)) {
        if (!word) continue;
        if (!joined) {
          at.set(start, unjoined.length);
          unjoined.push(word);
        }
        counts.set(word, (counts.get(word) || 0) + 1);
        if (!first.has(word)) first.set(word, at.get(start));
      }
      counts.forEach((count, word) => {
        let entry = vocabulary.get(word);
        if (!entry) vocabulary.set(word, entry = {postings: [], weight: 0});
        entry.postings.push(order, field, count, first.get(word));
        entry.weight = Math.max(entry.weight, weights[field]);
      });
      return ` ${unjoined.join(' ')} `;
    });
    const layout = nameLayout(texts[0]);
    return {item, order, layout, folded, name: folded[0].trim()};
  });
  const cache = new Map();

  // Every indexed word a query word reaches, with its kind and quality.
  function resolve(term, mode) {
    const key = `${mode}\u0000${term.exact ? '=' : ''}${term.word}`;
    if (cache.has(key)) return cache.get(key);
    const termMode = term.exact ? 'exact' : mode;
    const words = new Map();
    let strong = false;
    for (const word of vocabulary.keys()) {
      const found = matchWord(term.word, word, termMode, false);
      if (!found) continue;
      words.set(word, found);
      if (found.kind !== 'substring') strong = true;
    }
    // Typos run only when the word as typed reaches nothing (Typesense's
    // typo_tokens_threshold): "card" never pulls in "cart" or "hard".
    const typos = termMode === 'fuzzy' && !strong && allowedTypos(term.word) > 0;
    if (typos) {
      for (const word of vocabulary.keys()) {
        if (words.has(word)) continue;
        const found = matchWord(term.word, word, termMode, true);
        if (found) words.set(word, found);
      }
    }
    const resolved = {words, strong, typos, mode: termMode};
    if (cache.size >= TERM_CACHE_LIMIT) cache.clear();
    cache.set(key, resolved);
    return resolved;
  }

  function correction(term, resolved, mode) {
    if (term.exact || term.word.length < 3 || vocabulary.has(term.word)) return null;
    if (mode !== 'exact' && resolved.strong) return null;
    const max = Math.max(1, allowedTypos(term.word));
    // Closest first, then the word from the heaviest field, the most items,
    // and the shortest spelling. Exact mode also completes a partial word.
    const before = (a, b) => {
      for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return a[index] < b[index];
      return false;
    };
    let best = null;
    for (const [word, entry] of vocabulary) {
      if (word.length < 3) continue;
      const distance = mode === 'exact' && word.startsWith(term.word) ? 0.5 : typoDistance(term.word, word, max);
      if (distance > max) continue;
      const rank = [distance, -entry.weight, -entry.postings.length, word.length];
      if (!best || before(rank, best.rank)) best = {word, rank};
    }
    return best?.word ?? null;
  }

  /**
   * match: fuzzy (default) | prefix | exact. suggest: return a corrected
   * query when a word reaches nothing as typed. fields: limit the search to
   * these field names (Title only).
   */
  function search(query, {match = 'fuzzy', suggest = true, fields: only} = {}) {
    const mode = SEARCH_MATCH_MODES.includes(match) ? match : 'fuzzy';
    const parsed = parseQuery(query);
    if (!parsed.terms.length) return {results: docs.map(doc => ({item: doc.item, score: 0, matched: 0})), suggestion: null, partial: false};
    const allowed = fieldNames.map(name => !only || only.includes(name));
    const resolvedTerms = parsed.terms.map(term => resolve(term, mode));
    const best = resolvedTerms.map(() => new Float64Array(docs.length));
    // Per word: the earliest field it reached in each item, and its first word
    // index there. NONE marks an item the word did not reach.
    const NONE = fieldNames.length;
    const field = resolvedTerms.map(() => new Uint16Array(docs.length).fill(NONE));
    const position = resolvedTerms.map(() => new Uint32Array(docs.length));
    const reach = (t, doc, at, index) => {
      if (at > field[t][doc] || (at === field[t][doc] && index >= position[t][doc])) return;
      field[t][doc] = at;
      position[t][doc] = index;
    };
    resolvedTerms.forEach((resolved, t) => {
      resolved.words.forEach((found, word) => {
        const postings = vocabulary.get(word).postings;
        // Postings are flat [item, field, count, first word index] quads.
        for (let p = 0; p < postings.length; p += 4) {
          const at = postings[p + 1];
          if (!allowed[at]) continue;
          const doc = postings[p];
          const value = weights[at] * found.quality * (1 + 0.1 * Math.log2(Math.min(postings[p + 2], 32)));
          if (value > best[t][doc]) best[t][doc] = value;
          reach(t, doc, at, postings[p + 3]);
        }
      });
      if (resolved.mode !== 'fuzzy' || !allowed[0]) return;
      docs.forEach((doc, index) => {
        const found = matchLetters(parsed.terms[t].word, doc.layout);
        if (!found) return;
        best[t][index] = Math.max(best[t][index], weights[0] * found.quality);
        reach(t, index, 0, doc.layout.wordOf[found.positions[0]]);
      });
    });
    const scored = [];
    docs.forEach((doc, index) => {
      let matched = 0;
      let score = 0;
      let weakest = 0;
      let earliest = Infinity;
      best.forEach((values, t) => {
        if (values[index] <= 0) return;
        matched += 1;
        score += values[index];
        weakest = Math.max(weakest, field[t][index]);
        earliest = Math.min(earliest, position[t][index]);
      });
      if (!matched) return;
      if (parsed.phrases.some(phrase => !doc.folded.some((text, at) => allowed[at] && text.includes(` ${phrase.join(' ')} `)))) return;
      // Words next to each other, in query order, in one field.
      if (parsed.terms.length > 1) {
        const near = doc.folded.reduce((most, text, at) => (allowed[at] && text.includes(` ${parsed.text} `) ? Math.max(most, weights[at]) : most), 0);
        score += 0.3 * near;
      }
      // The tier: a title equal to the query, then a title starting with it,
      // then every word in the title, then the latest field in ranking order
      // that any word needed (keywords before path before snippet).
      let tier = 2 + weakest;
      if (weakest === 0 && doc.name === parsed.text) tier = 0;
      else if (weakest === 0 && doc.name.startsWith(parsed.text)) tier = 1;
      scored.push({doc, score, matched, tier, earliest});
    });
    let results = scored.filter(entry => entry.matched === parsed.terms.length);
    // AND first; fuzzy relaxes to the items that match the most words.
    const partial = !results.length && mode === 'fuzzy' && parsed.terms.length > 1;
    if (partial) results = scored;
    // More matched words, then the tier, then match quality, then the match
    // nearer the start of its field, then the shorter title, then authored order.
    results.sort((a, b) => b.matched - a.matched
      || a.tier - b.tier
      || b.score - a.score
      || a.earliest - b.earliest
      || a.doc.name.length - b.doc.name.length
      || a.doc.order - b.doc.order);
    let suggestion = null;
    if (suggest) {
      let changed = false;
      const words = parsed.terms.filter(term => !term.exact).map((term, index) => {
        const fixed = correction(term, resolve(term, mode), mode);
        if (fixed && fixed !== term.word) changed = true;
        return fixed || term.word;
      });
      if (changed) suggestion = [...parsed.phrases.map(phrase => `"${phrase.join(' ')}"`), ...words].join(' ');
    }
    return {results: results.map(({doc, score, matched}) => ({item: doc.item, score, matched})), suggestion, partial};
  }

  /** Source ranges of text that the query matched, for <mark> rendering. */
  function highlight(text, query, {match = 'fuzzy', field = fieldNames[0]} = {}) {
    const mode = SEARCH_MATCH_MODES.includes(match) ? match : 'fuzzy';
    const value = String(text ?? '');
    const parsed = parseQuery(query);
    const ranges = [];
    const words = searchWords(value);
    parsed.terms.forEach(term => {
      const resolved = resolve(term, mode);
      let hit = false;
      for (const entry of words) {
        const found = resolved.words.get(entry.word) ?? matchWord(term.word, entry.word, resolved.mode, resolved.typos);
        if (!found) continue;
        hit = true;
        if (found.kind === 'prefix') ranges.push([entry.start, Math.min(entry.end, entry.start + term.word.length)]);
        else if (found.kind === 'substring') ranges.push([entry.start + found.at, Math.min(entry.end, entry.start + found.at + term.word.length)]);
        else ranges.push([entry.start, entry.end]);
      }
      if (hit || resolved.mode !== 'fuzzy' || field !== fieldNames[0]) return;
      const layout = nameLayout(value);
      matchLetters(term.word, layout)?.positions.forEach(at => ranges.push([layout.offsets[at], layout.offsets[at] + 1]));
    });
    ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    return ranges.reduce((merged, range) => {
      const last = merged[merged.length - 1];
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else merged.push([...range]);
      return merged;
    }, []);
  }

  return {search, highlight, size: docs.length};
}

/** Split text into plain and matched segments from highlight ranges. */
export function splitSearchHighlights(text, ranges = []) {
  const value = String(text ?? '');
  const segments = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) segments.push({text: value.slice(cursor, start), match: false});
    if (end > start) segments.push({text: value.slice(start, end), match: true});
    cursor = Math.max(cursor, end);
  }
  if (cursor < value.length) segments.push({text: value.slice(cursor), match: false});
  return segments;
}
