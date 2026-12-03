/** Shared lifecycle for pattern hosts whose existing runtimes own their light DOM. */
import { nothing, type PropertyValues } from "lit";
import { NanaosElement } from "../capabilities/element/nanaos-element";
const connections = new WeakMap<HTMLElement, { connected: boolean; waiting: Array<() => void> }>();
export function whenPatternElementConnected(host: HTMLElement): Promise<void> {
  let connection = connections.get(host);
  if (!connection) { connection = { connected: false, waiting: [] }; connections.set(host, connection); }
  return connection.connected ? Promise.resolve() : new Promise(resolve => connection!.waiting.push(resolve));
}
function markConnected(host: HTMLElement, connected: boolean) {
  let connection = connections.get(host);
  if (!connection) { connection = { connected, waiting: [] }; connections.set(host, connection); }
  connection.connected = connected;
  if (connected) connection.waiting.splice(0).forEach(resolve => resolve());
}

/** Preserve values edited in the runtime unless the corresponding input changed. */
export function preservePatternValues<T extends object>(options: T, previous: T, current: Partial<T>): T {
  return { ...options, ...Object.fromEntries(Object.entries(current).filter(([name]) => Object.is(options[name as keyof T], previous[name as keyof T]))) } as T;
}
type PatternRuntime = { destroy(): void } | (() => void) | undefined;
type ReadyElement = HTMLElement & { updateComplete?: Promise<unknown> };

const patternTags = new Set(["n-carousel", "n-configuration", "n-content-blocks", "n-content-layout", "n-footer", "n-form", "n-gallery", "n-header", "n-lightbox", "n-playground", "n-sidebar", "n-search", "n-search-dialog", "n-selection-list", "n-subscribe", "n-worksheet"]);

const componentDefinitions: Record<string, () => Promise<unknown>> = {
  "n-accordion": () => import("../../packages/web-components/n-accordion.js"),
  "n-avatar": () => import("../../packages/web-components/n-avatar.js"),
  "n-binary-selector": () => import("../../packages/web-components/n-binary-selector.js"),
  "n-breadcrumb": () => import("../../packages/web-components/n-breadcrumb.js"),
  "n-button": () => import("../../packages/web-components/n-button.js"),
  "n-button-group": () => import("../../packages/web-components/n-button-group.js"),
  "n-calendar": () => import("../../packages/web-components/n-calendar.js"),
  "n-callout": () => import("../../packages/web-components/n-callout.js"),
  "n-card": () => import("../../packages/web-components/n-card.js"),
  "n-card-grid": () => import("../../packages/web-components/n-card-grid.js"),
  "n-checkbox": () => import("../../packages/web-components/n-checkbox.js"),
  "n-chip": () => import("../../packages/web-components/n-chip.js"),
  "n-chip-group": () => import("../../packages/web-components/n-chip-group.js"),
  "n-code": () => import("../../packages/web-components/n-code.js"),
  "n-collapsible": () => import("../../packages/web-components/n-collapsible.js"),
  "n-combobox": () => import("../../packages/web-components/n-combobox.js"),
  "n-date-input": () => import("../../packages/web-components/n-date-input.js"),
  "n-dialog": () => import("../../packages/web-components/n-dialog.js"),
  "n-divider": () => import("../../packages/web-components/n-divider.js"),
  "n-drawer": () => import("../../packages/web-components/n-drawer.js"),
  "n-dropdown-menu": () => import("../../packages/web-components/n-dropdown-menu.js"),
  "n-empty": () => import("../../packages/web-components/n-empty.js"),
  "n-field": () => import("../../packages/web-components/n-field.js"),
  "n-field-set": () => import("../../packages/web-components/n-field-set.js"),
  "n-hover-card": () => import("../../packages/web-components/n-hover-card.js"),
  "n-icon": () => import("../../packages/web-components/n-icon.js"),
  "n-input": () => import("../../packages/web-components/n-input.js"),
  "n-list": () => import("../../packages/web-components/n-list.js"),
  "n-media": () => import("../../packages/web-components/n-media.js"),
  "n-pagination": () => import("../../packages/web-components/n-pagination.js"),
  "n-pane-trigger": () => import("../../packages/web-components/n-pane-trigger.js"),
  "n-popover": () => import("../../packages/web-components/n-popover.js"),
  "n-progress": () => import("../../packages/web-components/n-progress.js"),
  "n-prompt-input": () => import("../../packages/web-components/n-prompt-input.js"),
  "n-radio": () => import("../../packages/web-components/n-radio.js"),
  "n-radio-group": () => import("../../packages/web-components/n-radio-group.js"),
  "n-scroll-area": () => import("../../packages/web-components/n-scroll-area.js"),
  "n-select": () => import("../../packages/web-components/n-select.js"),
  "n-sidebar": () => import("../../packages/web-components/n-sidebar.js"),
  "n-skeleton": () => import("../../packages/web-components/n-skeleton.js"),
  "n-slider": () => import("../../packages/web-components/n-slider.js"),
  "n-spinner": () => import("../../packages/web-components/n-spinner.js"),
  "n-switch": () => import("../../packages/web-components/n-switch.js"),
  "n-table": () => import("../../packages/web-components/n-table.js"),
  "n-table-of-contents": () => import("../../packages/web-components/n-table-of-contents.js"),
  "n-tabs": () => import("../../packages/web-components/n-tabs.js"),
  "n-tag": () => import("../../packages/web-components/n-tag.js"),
  "n-textarea": () => import("../../packages/web-components/n-textarea.js"),
  "n-time-input": () => import("../../packages/web-components/n-time-input.js"),
  "n-toast": () => import("../../packages/web-components/n-toast.js"),
  "n-toggle": () => import("../../packages/web-components/n-toggle.js"),
  "n-toggle-group": () => import("../../packages/web-components/n-toggle-group.js"),
  "n-tooltip": () => import("../../packages/web-components/n-tooltip.js"),
  "n-carousel": () => import("../../packages/web-components/n-carousel.js"),
  "n-configuration": () => import("../../packages/web-components/n-configuration.js"),
  "n-content-blocks": () => import("../../packages/web-components/n-content-blocks.js"),
  "n-content-layout": () => import("../../packages/web-components/n-content-layout.js"),
  "n-footer": () => import("../../packages/web-components/n-footer.js"),
  "n-form": () => import("../../packages/web-components/n-form.js"),
  "n-gallery": () => import("../../packages/web-components/n-gallery.js"),
  "n-header": () => import("../../packages/web-components/n-header.js"),
  "n-lightbox": () => import("../../packages/web-components/n-lightbox.js"),
  "n-playground": () => import("../../packages/web-components/n-playground.js"),
  "n-search": () => import("../../packages/web-components/n-search.js"),
  "n-search-dialog": () => import("../../packages/web-components/n-search-dialog.js"),
  "n-selection-list": () => import("../../packages/web-components/n-selection-list.js"),
  "n-subscribe": () => import("../../packages/web-components/n-subscribe.js"),
  "n-worksheet": () => import("../../packages/web-components/n-worksheet.js"),
};

/** Register one runtime-created host before connection, without waiting for hydration. */
export async function registerPatternControl(control: HTMLElement): Promise<void> {
  const registry = control.ownerDocument.defaultView?.customElements;
  const tag = control.localName;
  if (!registry || registry.get(tag) || !componentDefinitions[tag]) return;
  const definition = await componentDefinitions[tag]() as { defineCustomElement(): void };
  if (registry === globalThis.customElements && !registry.get(tag)) definition.defineCustomElement();
}

/** Register only composed public components present in this pattern's document. */
export async function registerPatternChildren(root: HTMLElement): Promise<void> {
  const registry = root.ownerDocument.defaultView?.customElements;
  if (!registry) return;
  const elements = [root, ...Array.from(root.querySelectorAll<ReadyElement>("*"))];
  const tags = [...new Set(elements.map(node => node.localName))];
  await Promise.all(tags.map(async tag => {
    if (registry.get(tag) || !componentDefinitions[tag]) return;
    const definition = await componentDefinitions[tag]() as { defineCustomElement(): void };
    if (registry === globalThis.customElements && !registry.get(tag)) definition.defineCustomElement();
  }));
  await Promise.all(elements.filter(node => componentDefinitions[node.localName] && !patternTags.has(node.localName)).map(node => (node as ReadyElement).updateComplete));
}

/** Read canonical renderer attributes without replacing live public control hosts. */
export function patternMarkupElement(host: HTMLElement, markup: string, selector: string): HTMLElement {
  const template = host.ownerDocument.createElement("template");
  template.innerHTML = markup;
  const element = template.content.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Pattern renderer is missing ${selector}.`);
  return element;
}
export function syncPatternAttributes(target: Element, source: Element, names: readonly string[]): void {
  for (const name of names) {
    const value = source.getAttribute(name);
    if (value === null) target.removeAttribute(name);
    else if (target.getAttribute(name) !== value) target.setAttribute(name, value);
  }
}

/** Parse trusted pattern renderer output without cloning authored content nodes. */
export function renderPatternMarkup(host: HTMLElement, markup: string, authoredNodes: readonly Node[] = []): HTMLElement {
  const template = host.ownerDocument.createElement("template");
  template.innerHTML = markup;
  const root = template.content.firstElementChild as HTMLElement | null;
  if (!root) throw new Error(`[nanaos/${host.localName}] Pattern renderer did not return a root.`);
  host.replaceChildren(template.content);
  for (const node of authoredNodes) root.append(node);
  return root;
}

/** Use original authored root anatomy when supplied; preserve its node identity. */
export function authoredPatternRoot(nodes: readonly Node[], selector: string): HTMLElement | undefined {
  for (const node of nodes) {
    if (node.nodeType !== 1) continue;
    const element = node as HTMLElement;
    if (element.matches(selector)) return element;
    const descendant = element.querySelector<HTMLElement>(selector);
    if (descendant) return descendant;
  }
  return undefined;
}

export function parsePatternOptions<T extends object>(value: T | string | undefined): T {
  if (typeof value !== "string") return (value ?? {}) as T;
  if (!value.trim()) return {} as T;
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new TypeError("Pattern options must be a JSON object.");
  return parsed as T;
}

export function patternOptions<T extends object>(options: T | string | undefined, properties: Partial<T>): T {
  return { ...parsePatternOptions(options), ...Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)) } as T;
}

export interface PatternElementDefinition<Options, Controller extends PatternRuntime> {
  render(options: Options, authoredNodes: readonly Node[]): HTMLElement;
  mount(root: HTMLElement, options: Options): Controller | Promise<Controller>;
  register?(root: HTMLElement): Promise<void>;
  preserveState?(options: Options, previous: Options, root: HTMLElement, controller: Controller | undefined): Options;
}

export interface PatternElementController<Options, Controller extends PatternRuntime> {
  readonly controller: Controller | undefined;
  readonly root: HTMLElement | undefined;
  readonly ready: Promise<Controller | undefined>;
  connect(options: Options, refresh?: boolean): Promise<Controller | undefined>;
  disconnect(): void;
}

export function createPatternElementController<Options, Controller extends PatternRuntime>(
  host: HTMLElement,
  definition: PatternElementDefinition<Options, Controller>,
): PatternElementController<Options, Controller> {
  const authoredNodes = Array.from(host.childNodes);
  let generation = 0;
  let root: HTMLElement | undefined;
  let previousOptions: Options | undefined;
  let controller: Controller | undefined;
  let ready: Promise<Controller | undefined> = Promise.resolve(undefined);
  const dispose = (runtime: PatternRuntime) => typeof runtime === "function" ? runtime() : runtime?.destroy();
  const disconnect = () => {
    generation++;
    markConnected(host, false);
    dispose(controller);
    controller = undefined;
  };
  return {
    get controller() { return controller; },
    get root() { return root; },
    get ready() { return ready; },
    connect(options, refresh = false) {
      const inputOptions = options;
      if (root && previousOptions !== undefined && refresh) options = definition.preserveState?.(options, previousOptions, root, controller) ?? options;
      previousOptions = inputOptions;
      disconnect();
      const currentGeneration = generation;
      if (!root || refresh) root = definition.render(options, authoredNodes);
      const target = root;
      ready = (async () => {
        await (definition.register ?? registerPatternChildren)(target);
        if (currentGeneration !== generation || !host.isConnected) return undefined;
        const mounted = await definition.mount(target, options);
        if (currentGeneration !== generation || !host.isConnected) { dispose(mounted); return undefined; }
        controller = mounted;
        return mounted;
      })();
      markConnected(host, true);
      // Keep lifecycle-initiated async failures observable without an unhandled rejection.
      void ready.catch(error => {
        if (currentGeneration === generation) {
          host.dispatchEvent(new CustomEvent("pattern-error", { bubbles: true, detail: { error } }));
          console.error(`[nanaos/${host.localName}] Could not mount pattern.`, error);
        }
      });
      return ready;
    },
    disconnect,
  };
}

/**
 * Base class for a pattern host: the pattern runtime renders and binds the
 * light DOM through createPatternElementController, so Lit renders nothing
 * into a detached fragment and only owns properties and attributes.
 */
export abstract class PatternHost<Options extends object, Controller extends PatternRuntime> extends NanaosElement {
  protected runtime?: PatternElementController<Options, Controller>;

  protected abstract configuration(): Options;
  protected abstract definition(): PatternElementDefinition<Options, Controller>;

  protected override createRenderRoot(): HTMLElement | DocumentFragment {
    return this.ownerDocument.createDocumentFragment();
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.runtime = createPatternElementController(this, this.definition());
    void this.runtime.connect(this.configuration());
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.runtime) void this.runtime.connect(this.configuration());
  }

  protected override updated(changed: PropertyValues): void {
    const rerender = this.rendered;
    super.updated(changed);
    if (rerender && this.runtime) void this.runtime.connect(this.configuration(), true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.runtime?.disconnect();
  }

  async getController(): Promise<Controller | undefined> {
    await whenPatternElementConnected(this);
    return this.runtime?.ready;
  }

  render() {
    return nothing;
  }
}
