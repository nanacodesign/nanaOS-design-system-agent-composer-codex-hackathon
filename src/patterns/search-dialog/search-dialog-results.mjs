import {SEARCH_MATCH_MODES, createSearchIndex, splitSearchHighlights} from './search-dialog-match.mjs';

let paneId = 0;
// Sorting reorders rows in place. Every module copy keeps the authored order
// here, so a re-mount (host re-render, reconnect, or another copy taking over)
// does not read the last sort as the authored order.
const ROW_ORDER = Symbol.for('nanaos.search-dialog.row-order.v1');

// resultSlots names the four parts of a result row. Omitted or
// blank keeps all four, none keeps none, and an unknown word is reported once.
const RESULT_SLOTS = ['start-icon', 'title', 'path', 'snippet'];
let reportedResultSlots = '';
const resolveResultSlots = value => {
  const words = String(value ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [...RESULT_SLOTS];
  if (words.length === 1 && words[0] === 'none') return [];
  const unknown = words.filter(word => !RESULT_SLOTS.includes(word));
  if (unknown.length && reportedResultSlots !== value) {
    reportedResultSlots = value;
    console.error(`[nanaos/search-dialog] Unsupported result slots: ${unknown.join(', ')}. Expected ${RESULT_SLOTS.join(', ')}.`);
  }
  return RESULT_SLOTS.filter(slot => words.includes(slot));
};
// submit names what Enter does on the query. open-result opens the
// active result, as a palette does: the List is in view beside the keys, so
// the first result is already chosen. show-results commits the query: the
// field lets focus go, a soft keyboard lowers, and the List it covered fills
// the sheet with its first row active, to be chosen by touch. Omitted, it
// follows the kind: popup opens, full-page shows. The soft keyboard's Enter
// key is labelled to match, and the query asks for the search keyboard.
const SUBMITS = ['open-result', 'show-results'];
const ENTER_KEY_HINTS = {'open-result': 'go', 'show-results': 'search'};
const QUERY_HINTS = ['inputmode', 'enterkeyhint'];
let reportedSubmit = '';
const resolveSubmit = (value, fullPage) => {
  if (SUBMITS.includes(value)) return value;
  if (value && reportedSubmit !== value) {
    reportedSubmit = value;
    console.error(`[nanaos/search-dialog] Unsupported submit: ${value}. Expected ${SUBMITS.join(' | ')}.`);
  }
  return fullPage ? 'show-results' : 'open-result';
};
// The title line holds title and path with a separator between them; the
// separator shows only while both are shown.
const applyLineSlots = (row, slots) => {
  const title = slots.includes('title');
  const path = slots.includes('path');
  row.querySelectorAll('.search-dialog-result__title').forEach(node => { node.hidden = !title; });
  row.querySelectorAll('.search-dialog-result__path').forEach(node => { node.hidden = !path; });
  row.querySelectorAll('.search-dialog-result__separator').forEach(node => { node.hidden = !(title && path); });
};

// Optional authored-result controller. Data and destinations stay host-owned.
// The bridge hands it the content and closes whichever surface holds it.
export function mountSearchDialogResults(content, {close: closeSurface = () => {}, id = ''} = {}) {
  if (!content) return () => {};
  const doc = content.ownerDocument;
  const win = doc.defaultView;
  const queryHost = content.querySelector('.search-dialog-dialog__query');
  const current = [...content.querySelectorAll('[data-search-dialog-playground-row]')];
  // Rows the host reordered or replaced since the last render are a new authored order.
  const saved = content[ROW_ORDER];
  const rows = saved?.rendered.length === current.length && saved.rendered.every((row, index) => row === current[index]) ? saved.authored : current;
  const headings = [...content.querySelectorAll('[data-search-dialog-playground-group]')];
  const list = content.querySelector('[data-search-dialog-playground-results]');
  const preview = content.querySelector('[data-search-dialog-playground-preview]');
  const close = content.querySelector('[data-search-dialog-close]');
  const listeners = [];
  const on = (target, type, fn, options) => {
    target?.addEventListener(type, fn, options);
    listeners.push(() => target?.removeEventListener(type, fn, options));
  };
  let active = rows[0];
  let visible = [];
  let rendering = false;
  let observer = null;
  const queryInput = () => queryHost?.querySelector('input');
  const submit = () => resolveSubmit(content.dataset.submit, content.dataset.kind === 'full-page');
  // The query's keyboard hints are the pattern's: the host's own values return
  // on dispose.
  const authoredHints = Object.fromEntries(QUERY_HINTS.map(name => [name, queryHost?.getAttribute(name) ?? null]));
  const applyHints = mode => {
    if (!queryHost) return;
    for (const [name, value] of [['inputmode', 'search'], ['enterkeyhint', ENTER_KEY_HINTS[mode]]]) if (queryHost.getAttribute(name) !== value) queryHost.setAttribute(name, value);
  };
  const text = (row, selector) => row.querySelector(selector)?.textContent?.trim() || '';
  const entries = rows.map((row, index) => ({
    row, index,
    title: text(row, '.search-dialog-result__title'),
    keywords: row.dataset.keywords || '',
    path: text(row, '.search-dialog-result__path'),
    snippet: text(row, '.search-dialog-result__snippet'),
    group: row.dataset.resultGroup || 'Results',
    created: Date.parse(row.dataset.created || '') || 0,
    edited: Date.parse(row.dataset.edited || '') || 0,
  }));
  // Title ranks first; data-keywords holds aliases a row answers to.
  const index = createSearchIndex(entries, {fields: {title: 1, keywords: 0.9, path: 0.4, snippet: 0.3}});
  const suggestionRow = content.querySelector('[data-search-suggestion]');
  let suggestion = null;
  const sortLabels = {
    'best-match': 'Best matches',
    'edited-desc': 'Last edited: Newest first',
    'edited-asc': 'Last edited: Oldest first',
    'created-desc': 'Created: Newest first',
    'created-asc': 'Created: Oldest first',
  };
  const set = (key, value) => {
    const serialized = String(value);
    if (content.dataset[key] !== serialized) content.dataset[key] = serialized;
  };
  const highlight = (node, value, ranges) => {
    if (!node) return;
    node.replaceChildren(...splitSearchHighlights(value, ranges).map(segment => {
      if (!segment.match) return doc.createTextNode(segment.text);
      const mark = doc.createElement('mark');
      mark.textContent = segment.text;
      return mark;
    }));
  };
  const syncPreview = () => {
    rows.forEach(row => row.toggleAttribute('data-active', row === active));
    const entry = entries.find(item => item.row === active);
    const heading = preview?.querySelector('[data-search-preview-title]');
    const path = preview?.querySelector('[data-search-preview-path]');
    const description = preview?.querySelector('[data-search-preview-description]');
    const link = preview?.querySelector('n-button[as="a"]');
    if (heading) heading.textContent = entry?.title || 'No result selected';
    if (path) path.textContent = entry ? text(entry.row, '.search-dialog-result__path') : '';
    if (description) description.textContent = entry?.snippet || 'Try a different search or filter.';
    if (link) {
      link.hidden = !entry;
      if (entry) link.setAttribute('href', entry.row.getAttribute('href'));
    }
  };
  const render = () => {
    if (rendering) return;
    rendering = true;
    const fullPage = content.dataset.kind === 'full-page';
    const submitMode = resolveSubmit(content.dataset.submit, fullPage);
    applyHints(submitMode);
    const resultSlots = resolveResultSlots(content.dataset.resultSlots);
    const slot = name => resultSlots.includes(name);
    const grouped = content.dataset.grouped === 'true';
    const showPreview = content.dataset.preview === 'true';
    const filters = content.dataset.filters !== 'false';
    const sort = sortLabels[content.dataset.sort] ? content.dataset.sort : 'best-match';
    const scope = content.dataset.scope || 'all';
    const titleOnly = content.dataset.titleOnly === 'true';
    const match = SEARCH_MATCH_MODES.includes(content.dataset.match) ? content.dataset.match : 'fuzzy';
    const suggest = content.dataset.suggest !== 'false';
    const query = queryInput()?.value ?? queryHost?.getAttribute('value') ?? '';
    const found = index.search(query, {match, suggest, fields: titleOnly ? ['title'] : undefined});
    const rank = new Map(found.results.map((result, position) => [result.item, position]));
    suggestion = found.suggestion;
    const matching = entries.filter(entry => (scope === 'all' || entry.group.toLowerCase().replaceAll(' ', '-') === scope) && rank.has(entry));
    matching.sort((a, b) => {
      if (sort === 'best-match') return rank.get(a) - rank.get(b);
      const [field, direction] = sort.split('-');
      // Undated results remain last in either direction.
      if (!a[field] || !b[field]) return Number(!a[field]) - Number(!b[field]) || a.index - b.index;
      return (a[field] - b[field]) * (direction === 'desc' ? -1 : 1) || a.index - b.index;
    });
    visible = matching.map(entry => entry.row);
    const groupOrder = [...new Set(entries.map(entry => entry.group))];
    const ordered = grouped ? groupOrder.flatMap(group => matching.filter(entry => entry.group === group)) : matching;
    visible = ordered.map(entry => entry.row);
    const parent = rows[0]?.parentElement || list;
    if (parent) {
      let seenGroup = '';
      ordered.forEach(entry => {
        if (grouped && entry.group !== seenGroup) {
          const heading = headings.find(node => node.dataset.resultGroup === entry.group);
          if (heading) {
            heading.hidden = false;
            const divider = heading.querySelector('n-divider');
            if (divider) divider.hidden = !seenGroup;
            parent.append(heading);
          }
          seenGroup = entry.group;
        }
        parent.append(entry.row);
      });
    }
    content[ROW_ORDER] = {authored: rows, rendered: [...content.querySelectorAll('[data-search-dialog-playground-row]')]};
    headings.forEach(heading => { heading.hidden = !grouped || !matching.some(entry => entry.group === heading.dataset.resultGroup); });
    const shown = new Set(visible);
    entries.forEach(entry => {
      entry.row.hidden = !shown.has(entry.row);
      const snippet = entry.row.querySelector('.search-dialog-result__snippet');
      const showSnippet = slot('snippet') && !!snippet;
      entry.row.classList.toggle('search-dialog-result--snippet', showSnippet);
      entry.row.toggleAttribute('data-search-dialog-result-snippet', showSnippet);
      if (snippet) snippet.hidden = !slot('snippet');
      applyLineSlots(entry.row, resultSlots);
      // Only shown rows are marked: a hidden row is marked again when it returns.
      if (entry.row.hidden) return;
      highlight(entry.row.querySelector('.search-dialog-result__title'), entry.title, index.highlight(entry.title, query, {match, field: 'title'}));
      highlight(snippet, entry.snippet, titleOnly ? [] : index.highlight(entry.snippet, query, {match, field: 'snippet'}));
    });
    if (suggestionRow) {
      suggestionRow.hidden = !suggestion;
      const suggested = suggestionRow.querySelector('[data-search-suggestion-query]');
      if (suggested) suggested.textContent = suggestion || '';
      // The suggestion row keeps its title, the query it offers; path follows.
      applyLineSlots(suggestionRow, slot('path') ? ['title', 'path'] : ['title']);
    }
    // start-icon is the List's own slot, forwarded; the List hides every row's icon.
    if (list) {
      const listSlots = slot('start-icon') ? 'label start-icon' : 'label';
      if (list.getAttribute('slots') !== listSlots) list.setAttribute('slots', listSlots);
    }
    if (!shown.has(active)) active = visible[0];
    const count = content.querySelector('[data-search-result-count]');
    if (count) count.textContent = `Search results (${visible.length})`;
    const empty = content.querySelector('[data-search-empty]');
    if (empty) empty.hidden = visible.length > 0;
    // full-page keeps the query row and the List; every popup region stays hidden
    // whatever its own boolean says, and the close Button appears. The bridge
    // holds the content in the Drawer surface.
    if (preview) preview.hidden = fullPage || !showPreview;
    const filterPanel = content.querySelector('[data-search-filters]');
    if (filterPanel) filterPanel.hidden = fullPage || !filters;
    content.querySelectorAll('.search-dialog-dialog__result-toolbar, .search-dialog-dialog__toolbar [data-search-toggle]').forEach(node => { node.hidden = fullPage; });
    if (close) close.hidden = !fullPage;
    for (const [key, enabled, label] of [['preview', showPreview, 'highlight pane'], ['filters', filters, 'filters']]) {
      const toggle = content.querySelector(`[data-search-toggle="${key}"]`);
      if (toggle) {
        if (toggle.matches('n-pane-trigger')) {
          if (toggle.open !== enabled) toggle.open = enabled;
          if (preview && !preview.id) {
            // Each module copy (source and element bundle) keeps its own counter.
            let id;
            let paneElementId;
            do paneElementId = `${id || 'search-dialog'}-highlight-${++paneId}`; while (doc.getElementById(paneElementId));
            preview.id = paneElementId;
          }
          toggle.controls = preview?.id || '';
        } else if (toggle.pressed !== enabled) toggle.pressed = enabled;
        toggle.label = `${enabled ? 'Hide' : 'Show'} ${label}`;
        toggle.setAttribute('title', toggle.label);
      }
    }
    content.querySelectorAll('[data-search-scope] n-chip').forEach(chip => { chip.selected = chip.dataset.searchScopeValue === scope; });
    const sortControl = content.querySelector('[data-search-sort]');
    if (sortControl) { sortControl.label = sortLabels[sort]; sortControl.selected = sort; }
    set('kind', fullPage ? 'full-page' : 'popup');
    set('resultSlots', resultSlots.join(' ') || 'none');
    set('grouped', grouped);
    set('preview', showPreview);
    set('filters', filters);
    set('sort', sort);
    set('scope', scope);
    set('titleOnly', titleOnly);
    set('match', match);
    set('suggest', suggest);
    syncPreview();
    rendering = false;
    // This render has read every data-* value, including the writes a handler
    // made before calling it; drop their queued records so the observer does
    // not render (and announce) the same state a second time.
    observer?.takeRecords();
    content.dispatchEvent(new win.CustomEvent('search-dialog-state-change', {bubbles: true, detail: {kind: fullPage ? 'full-page' : 'popup', submit: submitMode, resultSlots: resultSlots.join(' ') || 'none', grouped, preview: showPreview, filters, sort, scope, titleOnly, match, suggest, query, suggestion, partial: found.partial, count: visible.length}}));
  };
  on(close, 'click', closeSurface);
  on(content, 'pane-trigger-change', event => {
    if (event.target.matches('n-pane-trigger[data-search-toggle="preview"]') && !rendering) {
      set('preview', event.detail.open);
      render();
    }
  });
  on(content, 'toggle-change', event => {
    const toggle = event.target.closest('[data-search-toggle]');
    if (toggle && !rendering) { set(toggle.dataset.searchToggle, event.detail.pressed); render(); }
  });
  on(content, 'dropdown-menu-select', event => {
    if (event.target.closest('[data-search-sort]')) { set('sort', event.detail.value); render(); }
  });
  on(content, 'chip-group-change', event => {
    if (event.target.closest('[data-search-scope]')) { set('scope', (event.detail.selectedValues[0] || 'all').toLowerCase().replaceAll(' ', '-')); render(); }
  });
  const applySuggestion = () => {
    const input = queryInput();
    if (!suggestion || !input) return;
    input.value = suggestion;
    render();
    input.focus({preventScroll: true});
  };
  on(suggestionRow, 'click', applySuggestion);
  on(queryHost, 'input', render);
  on(queryHost, 'input-change', render);
  // show-results: Enter commits the query. The field lets focus go, so a soft
  // keyboard lowers and the List fills the sheet; nothing opens, and no host
  // handler sees this Enter (a controlled host opens rows on Enter itself).
  // An IME's Enter settles the composition and is no commit.
  on(queryHost, 'keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
    if (submit() !== 'show-results') return;
    event.preventDefault();
    event.stopPropagation();
    queryInput()?.blur();
  }, {capture: true});
  // A finger that drags the results wants to read them: the field lets focus
  // go so the soft keyboard lowers, as a native list does. A drag on the
  // query row itself is a text selection and keeps it.
  on(content, 'touchmove', event => {
    const input = queryInput();
    if (!input || doc.activeElement !== input) return;
    if (event.target instanceof win.Element && event.target.closest('.search-dialog-dialog__toolbar')) return;
    input.blur();
  }, {passive: true});
  on(queryHost, 'keydown', event => {
    // With nothing to open, Enter takes the "Did you mean" query.
    if (event.key === 'Enter' && !visible.length && suggestion) { event.preventDefault(); applySuggestion(); return; }
    if (!visible.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Enter') { active?.click(); return; }
    const index = visible.indexOf(active);
    active = visible[(index + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length];
    syncPreview();
    active.scrollIntoView({block: 'nearest'});
  });
  rows.forEach(row => {
    on(row, 'pointerenter', () => { active = row; syncPreview(); });
    on(row, 'focus', () => { active = row; syncPreview(); });
    on(row, 'click', closeSurface);
  });
  observer = new win.MutationObserver(render);
  observer.observe(content, {attributes: true, attributeFilter: ['data-kind', 'data-submit', 'data-result-slots', 'data-grouped', 'data-preview', 'data-filters', 'data-sort', 'data-scope', 'data-title-only', 'data-match', 'data-suggest']});
  render();
  return () => {
    observer.disconnect();
    listeners.forEach(remove => remove());
    if (queryHost) for (const [name, value] of Object.entries(authoredHints)) { if (value === null) queryHost.removeAttribute(name); else queryHost.setAttribute(name, value); }
  };
}
