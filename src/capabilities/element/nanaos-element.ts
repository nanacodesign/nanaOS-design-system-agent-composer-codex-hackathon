// Shared base for every registered n-* element. Lit renders into the host's
// light DOM so the single global stylesheet, the cross-component surface rules,
// and authored children keep working. Attributes follow the kebab-case of the
// property name, and boolean attributes and properties read "false" as false.
import { LitElement, type PropertyDeclaration, type PropertyValues } from "lit";
import { containsThroughPortals, isPortalMark, portaledElementOf } from "../overlay/portal-anchor";

const kebab = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

export const booleanAttribute = {
  fromAttribute: (value: string | null): boolean => value !== null && value !== "false",
  toAttribute: (value: unknown): string | null => (value ? "" : null),
};

export type HostAttributeValue = string | number | boolean | null | undefined;

/**
 * A framework that server-renders a host and claims it later marks the host
 * with this attribute (the Web Components Community Group's defer-hydration
 * protocol) and removes it once the host is claimed. Until then the element
 * does not render: `customElements.define` upgrades every instance in the
 * document, and a render would rewrite light DOM that React has not hydrated
 * yet, inside a Suspense boundary still waiting its turn. A host written
 * without the attribute renders when its tag is defined.
 */
export const DEFER_HYDRATION = "defer-hydration";

export class NanaosElement extends LitElement {
  static override get observedAttributes(): string[] {
    return [...(super.observedAttributes ?? []), DEFER_HYDRATION];
  }

  private releaseHydration?: () => void;

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    if (name !== DEFER_HYDRATION) return super.attributeChangedCallback(name, old, value);
    if (value === null) this.releaseHydration?.();
  }

  // Lit awaits what scheduleUpdate returns, so the first render waits here
  // while the host defers hydration, and later updates queue behind it.
  protected override scheduleUpdate(): void | Promise<unknown> {
    if (this.hasUpdated || !this.hasAttribute(DEFER_HYDRATION)) return super.scheduleUpdate();
    return new Promise<void>((resolve) => {
      this.releaseHydration = resolve;
    }).then(() => {
      this.releaseHydration = undefined;
      return super.scheduleUpdate();
    });
  }

  static override createProperty(name: PropertyKey, options?: PropertyDeclaration): void {
    const declared: PropertyDeclaration = {
      ...(options ?? {}),
      ...(options?.attribute === undefined && typeof name === "string" ? { attribute: kebab(name) } : {}),
      ...(options?.type === Boolean && options?.converter === undefined ? { converter: booleanAttribute } : {}),
    };
    super.createProperty(name, declared);
  }

  // The React adapters forward `false` as "false" so a prop that defaults to
  // true can be turned off on the first render, before the element is defined
  // and React can only set attributes. Once the element is defined, React
  // assigns that same string to the property instead, where a non-empty string
  // is truthy: a Dialog closed through React reopened itself, and a Button
  // that went from disabled back to enabled stayed disabled. A boolean
  // property therefore reads "false" as false, as its attribute already does.
  protected static override getPropertyDescriptor(name: PropertyKey, key: string | symbol, options: PropertyDeclaration): PropertyDescriptor | undefined {
    const descriptor = super.getPropertyDescriptor(name, key, options);
    const set = descriptor?.set;
    if (options.type !== Boolean || !set) return descriptor;
    return {
      ...descriptor,
      set(this: NanaosElement, value: unknown) {
        set.call(this, value === "false" ? false : value);
      },
    };
  }

  private authoredNodes: Node[] | undefined;
  private adoptedControls = new WeakSet<Node>();
  private renders = 0;

  /** The element itself; recipes address their host through this name. */
  get host(): this {
    return this;
  }

  /** Child nodes authored before the first render, captured once. */
  protected get authoredChildNodes(): Node[] {
    return (this.authoredNodes ??= Array.from(this.childNodes));
  }

  /** Authored nodes for a named slot (`slot="name"`), or the unnamed ones without a name. */
  protected authoredSlot(name?: string): Node[] {
    return this.authoredChildNodes.filter((node) => {
      const slot = node instanceof Element ? node.getAttribute("slot") : null;
      return name ? slot === name : !slot;
    });
  }

  /**
   * The same nodes, for the render to place. Every node returned during a
   * render counts as placed, even one the template puts straight on the host
   * (n-tag renders its label at the template root). A render that reads a
   * slot without placing it, to hand nodes back for instance, uses authoredSlot().
   */
  protected slotted(name?: string): Node[] {
    this.slotProjection = true;
    const nodes = this.authoredSlot(name);
    for (const node of nodes) this.projected.add(node);
    return nodes;
  }

  /**
   * An authored native control hands its content to the host (n-button's
   * authored native button): the recipe moves the nodes the control held to
   * the host, and this puts them in the authored record, in the control's
   * place when it is still recorded, so slots read them as the host's own.
   * The control itself leaves the record for good: the recipe places it, so
   * a later render never takes it for a new authored child.
   */
  protected adoptAuthoredNodes(control: Node, nodes: Node[]): void {
    this.adoptedControls.add(control);
    const authored = this.authoredChildNodes;
    const index = authored.indexOf(control);
    if (index < 0) authored.push(...nodes.filter((node) => !authored.includes(node)));
    else authored.splice(index, 1, ...nodes);
  }

  /** True once the first render has completed, so `updated()` can tell a re-render apart. */
  protected get rendered(): boolean {
    return this.renders > 0;
  }

  /** Sets host attributes the way a rendered host did: `true` sets "", false/null/undefined removes. */
  protected syncHostAttributes(attributes: Record<string, HostAttributeValue>): void {
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined || value === null || value === false) this.removeAttribute(name);
      else this.setAttribute(name, value === true ? "" : String(value));
    }
  }

  protected override createRenderRoot(): HTMLElement | DocumentFragment {
    return this;
  }

  override connectedCallback(): void {
    this.authoredNodes ??= Array.from(this.childNodes);
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.childObserver?.disconnect();
    this.childObserver = undefined;
  }

  private managedNodes = new Set<Node>();

  // Authored nodes a render stopped placing, with the parent Lit left them in
  // (a detached wrapper, or null). A recipe that reads a slot under a condition
  // (Hover Card's actions on interactive, Textarea's default slot while no
  // supporting text shows) hands them back to the next render that places
  // them; the author did not remove them. A node the author removes through
  // this host, or that another parent takes, leaves the record.
  private parked = new Map<Node, { parent: ParentNode | null; root: Node }>();

  private park(node: Node): void {
    this.parked.set(node, { parent: node.parentNode, root: node.getRootNode() });
  }

  // The host holds a node it contains, or one inside a part of its render a
  // portal moved out: an open Drawer's viewport waits in <body>, and the
  // authored nodes it projects there are still the Drawer's.
  private holds(node: Node): boolean {
    return containsThroughPortals(this, node);
  }

  // Children added after the first render (a script appending a `slot="x"`
  // element, for instance) join the authored nodes before the next render, so
  // a re-render projects them the way a re-render used to.
  protected override update(changed: PropertyValues): void {
    // A script that set the host's textContent or innerHTML (a Stencil-era
    // habit, such as a runtime writing a shortcut Tag's label) also removed
    // the markers Lit renders between. Lit caches its root part on the host
    // as `_$litPart$`; once that part's start marker has left the host, drop
    // it, so this render starts over around the new authored nodes instead of
    // throwing on a marker that is gone. The nodes parked by the old root went
    // with it.
    const root = this as unknown as { _$litPart$?: { startNode: Node | null } };
    if (root._$litPart$ && root._$litPart$.startNode?.parentNode !== this) {
      delete root._$litPart$;
      this.parked.clear();
    }
    if (this.authoredNodes) {
      // A parked node that is connected again, that left the parent it was
      // parked in, or whose detached subtree moved as a whole (its root is
      // another node now) was adopted elsewhere: this host no longer owns it.
      for (const [node, place] of this.parked) {
        if (node.isConnected || node.parentNode !== place.parent || node.getRootNode() !== place.root) this.parked.delete(node);
      }
      const authored = this.authoredNodes.filter((node) => this.holds(node) || this.parked.has(node));
      for (const node of Array.from(this.childNodes)) {
        if (!this.foreign(node) || authored.includes(node)) continue;
        authored.push(node);
      }
      this.authoredNodes = authored;
    }
    // Only this render's slotted() calls say what is placed now.
    this.projected.clear();
    // The authored nodes the host holds now, with the parent each one has
    // before the commit: what the commit drops is judged against this.
    const held = new Map<Node, ParentNode | null>();
    for (const node of this.authoredNodes ?? []) if (this.holds(node)) held.set(node, node.parentNode);
    this.committing = true;
    try {
      super.update(changed);
    } finally {
      this.committing = false;
    }
    // The render has committed: mark the host (catalog scripts and a few
    // styles wait for this class), remember what Lit placed, and tidy slots.
    for (const placeholder of this.placeholders.values()) placeholder.remove();
    this.placeholders.clear();
    // What the commit placed is no longer parked. What it dropped is parked,
    // not removed, when Lit alone let go of it: the node is out of the host
    // and off the document, still under the parent it had or under none, and
    // not inside a DocumentFragment, which only a consumer makes. A node that
    // moved itself elsewhere from a lifecycle callback during the commit is
    // theirs now.
    for (const node of this.parked.keys()) if (this.holds(node)) this.parked.delete(node);
    for (const [node, parent] of held) {
      if (this.holds(node) || node.isConnected) continue;
      if (node.parentNode !== null && node.parentNode !== parent) continue;
      if (node.getRootNode().nodeType === Node.DOCUMENT_FRAGMENT_NODE) continue;
      this.park(node);
    }
    this.classList.add("hydrated");
    // A part of the render a portal moved out is Lit's too: the portal's
    // anchor names it, so the node that comes back on release is not taken
    // for a new authored child (the Drawer's viewport, slotted into its own
    // body, threw "the new child element contains the parent").
    const managed = new Set<Node>(this.childNodes);
    for (const node of this.childNodes) {
      const moved = portaledElementOf(node);
      if (moved) managed.add(moved);
    }
    this.managedNodes = managed;
    this.hideUnprojectedSlots();
    this.observeChildren();
  }

  private childObserver?: MutationObserver;

  // A host child neither Lit nor a portal put there. A portal leaves its
  // anchor and a hidden color context at the source; projecting that context
  // into the portaled viewport would read the color scope of <body>. A node a
  // runtime shows over the host for a moment (the Reorder Handle's held copy
  // and drop line, marked data-content-system) is the System's, not the
  // author's: projecting it would take it out of the top layer and put it in
  // a slot, where it would stand in for the author's content.
  private foreign(node: Node): boolean {
    return node.nodeType !== Node.COMMENT_NODE && !this.managedNodes.has(node) && !this.adoptedControls.has(node) && !isPortalMark(node) && !(node instanceof Element && node.hasAttribute("data-content-system"));
  }

  // A projecting element re-renders when a script adds a child to the host,
  // so the new node reaches its slot; Lit's own additions are already managed.
  private observeChildren(): void {
    if (this.childObserver || !this.slotProjection) return;
    this.childObserver = new MutationObserver((records) => {
      const foreign = records.some((record) => Array.from(record.addedNodes).some((node) => this.foreign(node)));
      if (foreign) this.requestUpdate();
    });
    this.childObserver.observe(this, { childList: true });
  }

  private committing = false;
  private placeholders = new Map<Node, Comment>();

  // A renderer that keeps its own record of the host's children, React for
  // one, still treats a projected node as the host's child after slotted()
  // moved it into the template. Filtering a List's rows called removeChild on
  // n-list, and swapping a keyed Media image or Hover Card trigger called
  // insertBefore with a reference that had moved; both threw NotFoundError.
  // These methods act on the authored nodes instead, in the author's order,
  // then the element re-renders so the template places them. Lit's own
  // commits and nodes the author never gave the host stay native.
  override appendChild<T extends Node>(node: T): T {
    return this.insertBefore(node, null);
  }

  // Lit leaves a slot position alone while it holds the same node, so a node
  // the render placed stays where it is until the re-render moves it, a new
  // node waits on the host, and a node removed and given back before the
  // re-render returns to the placeholder it left.
  override insertBefore<T extends Node>(node: T, child: Node | null): T {
    const authored = this.authoredNodes;
    if (this.committing || !authored || (child && !authored.includes(child)) || node.nodeType === Node.COMMENT_NODE || (this.managedNodes.has(node) && !authored.includes(node))) return super.insertBefore(node, child);
    if (node === child) return node;
    const nodes: Node[] = node.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? Array.from(node.childNodes) : [node];
    // A move among parked nodes (a reference that waits off the host, nodes
    // that wait themselves, or a new node for a slot whose nodes all wait)
    // stays off the host: the order is recorded, and the render that places
    // the slot puts them in it.
    const slotOf = (entry: Node): string => (entry instanceof Element ? entry.getAttribute("slot") ?? "" : "");
    const waiting = (entry: Node): boolean => {
      const siblings = authored.filter((other) => !nodes.includes(other) && slotOf(other) === slotOf(entry));
      return siblings.length > 0 && siblings.every((other) => this.parked.has(other));
    };
    const parkedMove = (child !== null && this.parked.has(child)) || nodes.every((entry) => this.parked.has(entry) || waiting(entry));
    for (const entry of nodes) this.parked.delete(entry);
    const list = authored.filter((entry) => !nodes.includes(entry));
    list.splice(child ? list.indexOf(child) : list.length, 0, ...nodes);
    this.authoredNodes = list;
    const placeholder = this.placeholders.get(node);
    this.placeholders.delete(node);
    if (placeholder?.parentNode) placeholder.replaceWith(node);
    else if (this.projected.has(node) && this.holds(node)) {
      // Placed by the render; the re-render moves it.
    } else if (parkedMove) {
      for (const entry of nodes) {
        (entry as ChildNode).remove();
        this.park(entry);
      }
    } else if (child && child.parentNode && child.parentNode !== this && !this.slotProjection) {
      // An element that never projects re-renders nothing, so the node joins
      // a reference a runtime moved where that reference now lives.
      child.parentNode.insertBefore(node, child);
    } else super.insertBefore(node, child?.parentNode === this ? child : null);
    if (this.slotProjection) this.requestUpdate();
    return node;
  }

  override removeChild<T extends Node>(child: T): T {
    const authored = this.authoredNodes;
    if (this.committing || !authored?.includes(child)) return super.removeChild(child);
    this.parked.delete(child);
    this.authoredNodes = authored.filter((node) => node !== child);
    if (child.parentNode && this.projected.has(child)) {
      const placeholder = this.ownerDocument.createComment("");
      (child as unknown as ChildNode).replaceWith(placeholder);
      this.placeholders.set(child, placeholder);
    } else if (child.parentNode === this) super.removeChild(child);
    else child.parentNode?.removeChild(child);
    if (this.slotProjection) this.requestUpdate();
    return child;
  }

  override replaceChild<T extends Node>(node: Node, child: T): T {
    if (this.committing || !this.authoredNodes?.includes(child)) return super.replaceChild(node, child);
    if (node !== child) {
      this.insertBefore(node, child);
      this.removeChild(child);
    }
    return child;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.renders += 1;
  }

  private slotProjection = false;
  private projected = new Set<Node>();
  private hiddenBySlot = new WeakSet<HTMLElement>();

  // Lit renders after the authored nodes it did not place: its root part's
  // start marker follows them, and a node the template places on the host
  // itself (n-tag's label) lands after the marker. A node still before the
  // marker was left behind, whether or not a slotted() call returned it
  // (Hover Card reads its image slot while the slots selection hides it); a
  // node after the marker was left behind only when no slotted() call did.
  private leftBehind(node: Node): boolean {
    if (node.parentNode !== this) return false;
    const start = (this as unknown as { _$litPart$?: { startNode: Node | null } })._$litPart$?.startNode;
    if (start && start.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING) return true;
    return !this.projected.has(node);
  }

  // An element that projects authored nodes through slotted() hides the
  // authored elements this render left behind, so content for a region the
  // render left out never shows beside the rendered root; a node placed later
  // is shown again. A text node cannot be hidden: it waits off the host,
  // parked, for the render that places it. Elements that never project leave
  // their children alone.
  private hideUnprojectedSlots(): void {
    if (!this.slotProjection) return;
    for (const node of this.authoredChildNodes) {
      if (node instanceof HTMLElement) {
        if (this.leftBehind(node)) {
          if (!node.hidden) { node.hidden = true; this.hiddenBySlot.add(node); }
        } else if (this.hiddenBySlot.has(node)) {
          node.hidden = false;
          this.hiddenBySlot.delete(node);
        }
      } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() && this.leftBehind(node)) {
        (node as ChildNode).remove();
        this.park(node);
      }
    }
  }

  /** Dispatches a bubbling, composed, cancelable CustomEvent. */
  protected emit<Detail>(name: string, detail?: Detail, init: EventInit = {}): boolean {
    return this.dispatchEvent(new CustomEvent<Detail>(name, { bubbles: true, composed: true, cancelable: true, ...init, detail }));
  }
}

export function defineElement(tag: string, constructor: CustomElementConstructor): void {
  if (!customElements.get(tag)) customElements.define(tag, constructor);
}
