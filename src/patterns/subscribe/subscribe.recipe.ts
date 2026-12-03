import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { normalizeRequestState, type RequestState } from "../../capabilities/async-state.mjs";
import { containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";

// Subscribe's two surfaces are Container style's fixed treatments, not one
// owner set: transparent paints nothing and filled paints the Surface
// background.
const SUBSCRIBE_SURFACES = ["transparent", "filled"] as const satisfies readonly ContainerStyle[];

const subscribeRecipe = defineRecipe({
  "name": "Subscribe",
  "slug": "subscribe",
  "owner": "pattern",
  "guideSource": "src/patterns/subscribe/subscribe.guide.json",
  "tag": "n-subscribe",
  "description": "The registered Web Component interface for the Subscribe pattern.",
  "version": "1.1.0",
  "summary": "Compose the existing public controls through a registered pattern host that owns the form's states.",
  "source": "src/patterns/subscribe/subscribe.recipe.ts",
  "props": [],
  "variants": {},
  "defaults": {},
  "slots": [
    {
      "name": "default",
      "description": "The product's Text Composition, including an optional consent Checkbox named newsletter-consent, before the email controls. Copy-only content keeps the pattern's default consent row.",
      "element": "div", "className": "subscribe__content"
    },
    {
      "name": "supporting",
      "description": "Optional product-owned supporting text after the controls and compact success confirmation. Save errors use the Input validation message below the email field. Use running text with an unclassed anchor for an always-underlined policy link. Omission creates no region or gap.",
      "element": "div", "className": "subscribe-pattern__supporting"
    }
  ],
  "tokens": {},
  "states": [
    "default"
  ],
  "capabilities": {},
  "accessibility": {
    "ariaRequirements": [
      "Preserve labels, keyboard access, and child component semantics.",
      "One polite status line announces consent feedback and success; Input owns email and save-error alerts."
    ]
  },
  "semantics": {
    "root": {
      "element": "n-subscribe"
    }
  },
  "reconciliation": { "signals": ["subscribe"], "supported": [] },
  "constraints": [
    "Pattern classification is independent of its registered Web Component interface."
  ],
  "examples": [
    {
      "id": "composition", "group": "Pattern",
      "title": "Subscribe",
      "html": "<div aria-label=\"Subscribe\"></div>",
      "webComponentHtml": "<n-subscribe></n-subscribe>"
    }
  ]
});

/** What leaves as `subscribe-submit` once the pattern's own check passes. */
export type SubscribeSubmitDetail = { email: string; consent: boolean; formData: FormData };

/**
 * The Subscribe pattern host. It draws the form around the product's Text
 * Composition: the consent Checkbox when `consent` is on, the email Input and
 * the submit Button. All controls retain their position through progress and
 * success; one compact status line confirms the next step. The form carries
 * `novalidate`, so on submit the pattern
 * checks the controls itself: a failing control marks itself, the first one
 * takes focus and the status line reads the message, with no browser bubble.
 * A passing form leaves as `subscribe-submit`. The product then sets `state`
 * to loading while it stores the address and to success once it has, or to
 * error after a failure; the form takes a new submit in error as at rest.
 * `surface` says whether the form paints a panel: transparent (the default)
 * sits on its container, filled paints Container style's filled panel with the
 * size's inset and the email field and consent box filled alike.
 */
export class NSubscribe extends NanaosElement {
  static readonly tag = "n-subscribe";
  @property() appearance: "neutral" | "brand" = "neutral";
  @property() layout: "stacked" | "inline" | "inline-icon" = "stacked";
  @property() width: "480" | "full" = "480";
  /** transparent paints nothing; filled paints Container style's filled panel, and the email field and consent box share the field fill. */
  @property() surface: "transparent" | "filled" = "transparent";
  @property() validation: "ready" | "error" = "ready";
  @property({ type: Boolean }) consent = true;
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ reflect: true }) state: RequestState = "default";
  @property() label = "Subscribe to updates";
  @property({ attribute: "email-label" }) emailLabel = "Email address";
  @property() placeholder = "";
  @property({ attribute: "consent-label" }) consentLabel = "I’d like to receive updates by email.";
  @property({ attribute: "submit-label" }) submitLabel = "Subscribe";
  @property({ attribute: "loading-label" }) loadingLabel?: string;
  @property({ attribute: "success-label" }) successLabel = "Request sent";
  @property() thanks = "Check your inbox to confirm your subscription.";
  @property({ attribute: "error-text" }) errorText = "Your address did not save. Try again in a moment.";
  @property({ attribute: "email-error" }) emailError = "Enter a complete email address.";
  @property({ attribute: "consent-error" }) consentError = "Tick the box to agree.";
  /** The pattern's own check found the box unticked; cleared when the reader ticks it. */
  @state() private consentFails = false;
  /** The pattern's own check found the address incomplete; cleared as the reader completes it. */
  @state() private emailFails = false;
  @state() private instantOperation = false;
  private keyboardSubmit = false;
  private authored = false;
  private listening = false;
  private normalizedState(): RequestState {
    return normalizeRequestState(this.state);
  }

  /** At rest or after a failure the form takes a submit; loading and success hold it. */
  private accepting(): boolean {
    const state = this.normalizedState();
    return state === "default" || state === "error";
  }

  private readonly submit = (event: Event): void => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    event.preventDefault();
    if (!this.accepting()) return;
    const box = this.consent ? form.querySelector<HTMLInputElement>('n-checkbox[name="newsletter-consent"] input[type="checkbox"]') : null;
    const field = form.querySelector<HTMLInputElement>('input[type="email"]');
    this.consentFails = Boolean(box && !box.checkValidity());
    this.emailFails = Boolean(field && !field.checkValidity());
    if (this.consentFails || this.emailFails) {
      (this.consentFails ? box : field)?.focus();
      return;
    }
    // An authored form may carry controls of its own; they keep the browser's check.
    if (this.authored && !form.reportValidity()) return;
    const submitter = (event as SubmitEvent).submitter;
    this.instantOperation = this.keyboardSubmit || Boolean(submitter?.matches(":focus-visible") && this.ownerDocument.documentElement.dataset.focusSource !== "pointer");
    const data = new FormData(form);
    this.emit<SubscribeSubmitDetail>("subscribe-submit", {
      email: String(data.get("email") ?? data.get("newsletter-email") ?? ""),
      consent: data.has("newsletter-consent"),
      formData: data,
    });
  };

  private readonly fieldInput = (event: Event): void => {
    if (this.emailFails && (event.target as HTMLInputElement).checkValidity()) this.emailFails = false;
  };

  private readonly boxChange = (event: Event): void => {
    if (!(event.target instanceof Element) || !event.target.matches('n-checkbox[name="newsletter-consent"]')) return;
    if ((event as CustomEvent<{ checked: boolean }>).detail?.checked) this.consentFails = false;
  };

  private readonly submissionKey = (event: Event): void => {
    const key = event as KeyboardEvent;
    if (key.key === "Enter" && key.target instanceof Element && key.target.matches('input[type="email"], button')) this.keyboardSubmit = true;
    if (key.key === " " && key.target instanceof HTMLButtonElement) this.keyboardSubmit = true;
  };

  private readonly submissionPointer = (): void => {
    this.keyboardSubmit = false;
    this.instantOperation = false;
  };

  /** A composition can own the consent slot; the form still owns its state. */
  private compositionConsent(): HTMLElement | null {
    for (const node of this.authoredSlot()) {
      if (!(node instanceof Element)) continue;
      const checkbox = node.querySelector<HTMLElement>('[data-composition-slot="consent"] > n-checkbox[name="newsletter-consent"]');
      if (checkbox) return checkbox;
    }
    return null;
  }

  private syncCompositionConsent(): void {
    const checkbox = this.compositionConsent();
    if (!checkbox) return;
    const visible = this.consent;
    const slot = checkbox.parentElement;
    if (slot) slot.hidden = !visible;
    const row = checkbox.closest<HTMLElement>(".typography-composition__line");
    if (row) row.hidden = !visible && Array.from(row.children).every((child) => child.hasAttribute("hidden"));
    const attributes: Record<string, string | null> = {
      appearance: this.appearance,
      label: this.consentLabel,
      required: "",
      disabled: !visible ? "" : null,
      "read-only": this.accepting() ? null : "",
      invalid: this.consentFails ? "" : null,
      description: this.consentFails ? this.consentError : null,
    };
    for (const [name, value] of Object.entries(attributes)) {
      if (value === null) checkbox.removeAttribute(name);
      else if (checkbox.getAttribute(name) !== value) checkbox.setAttribute(name, value);
    }
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.authored = Boolean(this.host.querySelector("form.subscribe-pattern"));
    if (changed.has("state") && !this.accepting()) {
      this.consentFails = false;
      this.emailFails = false;
    }
    if (changed.has("consent") && !this.consent) this.consentFails = false;
    if (!this.authored) this.syncCompositionConsent();
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.listening) {
      this.listening = true;
      this.host.addEventListener("submit", this.submit);
      this.host.addEventListener("checkbox-change", this.boxChange);
      this.host.addEventListener("keydown", this.submissionKey);
      this.host.addEventListener("pointerdown", this.submissionPointer);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.listening = false;
    this.host.removeEventListener("submit", this.submit);
    this.host.removeEventListener("checkbox-change", this.boxChange);
    this.host.removeEventListener("keydown", this.submissionKey);
    this.host.removeEventListener("pointerdown", this.submissionPointer);

  }

  /** What the status line reads: the consent check, the one message no control of its own announces. The Input's own alert reads emailError or errorText; this status line owns success. */
  private announcement(): string {
    return this.consentFails ? this.consentError : "";
  }

  // The form's size is its controls' context: no size is forwarded,
  // so the Input, Button and Checkbox read the form's explicit size or the
  // nearest context, and an explicit size on a composed control still wins.
  render() {
    if (this.authored) return html`${this.slotted()}`;
    const state = this.normalizedState();
    const busy = state === "loading";
    const success = state === "success";
    const failed = state === "error";
    const emailInvalid = this.validation === "error" || this.emailFails;
    const invalid = (state === "default" || failed) && (emailInvalid || failed);
    const errorMessage = emailInvalid ? this.emailError : this.errorText;
    const surface = containerStyleAttributes(SUBSCRIBE_SURFACES, this.surface, "transparent");
    const controls = html`<div class="subscribe-pattern__controls"><n-input appearance=${this.appearance} type="email" name="email" required label=${this.emailLabel} show-label="false" slots="none" supporting=${ifDefined(invalid ? errorMessage : undefined)} placeholder=${ifDefined(this.placeholder || undefined)} autocomplete="email" ?invalid=${invalid} ?read-only=${busy || success} @input=${this.fieldInput}></n-input><n-button appearance=${this.appearance} type="submit" surface="filled" shape="rectangle" class="subscribe-pattern__submit" slots=${this.layout === "inline-icon" ? "icon-only" : "label"} icon="arrow_forward" label=${this.submitLabel} state=${failed ? "default" : state} loading-label=${this.loadingLabel ?? "Subscribing…"} success-label=${this.successLabel}></n-button></div>`;
    return html`<form class="subscribe-pattern" data-appearance=${this.appearance} data-layout=${this.layout} data-size=${ifDefined(this.size)} data-width=${this.width} data-container-surface=${surface["data-container-surface"]} data-surface=${ifDefined(surface["data-surface"])} data-consent=${String(this.consent)} data-state=${state} data-motion-preference=${ifDefined(this.instantOperation ? "none" : undefined)} aria-label=${this.label} aria-busy=${ifDefined(busy ? "true" : undefined)} novalidate>${this.slotted()}${this.consent && !this.compositionConsent() ? html`<div class="subscribe-pattern__consent"><n-checkbox appearance=${this.appearance} name="newsletter-consent" value="updates" required label=${this.consentLabel} description=${ifDefined(this.consentFails ? this.consentError : undefined)} ?invalid=${this.consentFails} ?read-only=${busy || success}></n-checkbox></div>` : nothing}${controls}<p class=${success ? "subscribe-pattern__done" : "subscribe-pattern__status"} role="status" aria-live="polite">${success ? this.thanks : this.announcement()}</p>${this.authoredSlot("supporting").length ? html`<div class="subscribe-pattern__supporting inline-text-roles">${this.slotted("supporting")}</div>` : nothing}</form>`;
  }
}
