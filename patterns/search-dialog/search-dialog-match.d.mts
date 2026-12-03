/** fuzzy (default): word starts, letters in order (fc → Feature Card), parts of words, and typos by word length. prefix: word starts and plural or tense endings. exact: whole words only. Quoted text is an exact phrase in every mode. */
export type SearchMatchMode = "fuzzy" | "prefix" | "exact";

export declare const SEARCH_MATCH_MODES: readonly SearchMatchMode[];

export interface SearchIndexOptions {
  /** Item keys mapped to weights, in ranking order. The first key is the name field; it also matches letters in order. An item ranks by the latest field any query word needed, so list the name, then keywords or tags, then descriptive text. Values may be strings, numbers, or string arrays. Defaults to { title: 1 }. */
  fields?: Record<string, number>;
}

export interface SearchOptions {
  /** Defaults to fuzzy. */
  match?: SearchMatchMode;
  /** Return a corrected query when a word reaches nothing as typed. Defaults to true. */
  suggest?: boolean;
  /** Limit matching to these field names, such as ["title"] for Title only. */
  fields?: string[];
}

export interface SearchResult<T> {
  item: T;
  score: number;
  /** How many query words this item matched. */
  matched: number;
}

export interface SearchResponse<T> {
  /** Best match first: more matched words, then the tier (title equal to the query, title starting with it, every word in the title, then the latest field a word needed), then match quality, then the match nearer the start of its field, then the shorter name, then index order. An empty query returns every item in index order. */
  results: SearchResult<T>[];
  /** "Did you mean" query, or null when every word reaches the index as typed. */
  suggestion: string | null;
  /** True when no item matched every word and fuzzy returned the items that match the most words. */
  partial: boolean;
}

export interface SearchHighlightOptions {
  match?: SearchMatchMode;
  /** The field the text came from; only the name field marks letters in order. Defaults to the name field. */
  field?: string;
}

export interface SearchIndex<T> {
  search(query: string, options?: SearchOptions): SearchResponse<T>;
  /** Source [start, end) ranges the query matched in text. */
  highlight(text: string, query: string, options?: SearchHighlightOptions): Array<[number, number]>;
  readonly size: number;
}

export declare function createSearchIndex<T extends object>(items?: Iterable<T>, options?: SearchIndexOptions): SearchIndex<T>;

/** Words with source offsets; camelCase runs also return their joined form. */
export declare function searchWords(text: string): Array<{ word: string; start: number; end: number; joined?: true }>;

/** Plain and matched segments of text, ready for <mark> rendering. */
export declare function splitSearchHighlights(text: string, ranges?: Array<[number, number]>): Array<{ text: string; match: boolean }>;
