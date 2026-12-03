import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

type AvatarSize = "16" | "24" | "32" | "44" | "72" | "80";
type AvatarImageStatus = "idle" | "loading" | "loaded" | "error";

const AVATAR_SIZES = ["16", "24", "32", "44", "72", "80"];
const AVATAR_IMAGE_STATUSES = ["idle", "loading", "loaded", "error"];

const avatarRecipe = defineRecipe({
  name: "Avatar",
  slug: "avatar",
  reconciliation: {
    signals: ["avatar", "profile-image", "user-photo"],
  },
  tag: "n-avatar",
  description:
    "Circular user representation with image, fallback, and composed status badges.",
  version: "2.0.0",
  source: "src/components/avatar/avatar.recipe.ts",
  summary:
    "User image with fallback content and composed status badges.",
  externalSource: {
    shadcn: "https://ui.shadcn.com/docs/components/base/avatar",
    baseUi: "https://base-ui.com/react/components/avatar",
    registry:
      "https://ui.shadcn.com/r/styles/base-nova/avatar.json",
  },
  props: [
    {
      name: "src",
      type: "string",
      default: "",
      description: "Image URL passed to AvatarImage.",
    },
    {
      name: "alt",
      type: "string",
      default: "",
      description:
        "Accessible image text passed to AvatarImage. Use the represented account/person name, or leave empty only when adjacent text names it.",
    },
    {
      name: "fallback",
      type: "string",
      default: "NA",
      description:
        "Initials or short fallback text rendered by AvatarFallback while the image is unavailable.",
    },
    {
      name: "size",
      type: ["16", "24", "32", "44", "72", "80"],
      default: "32",
      description: "Avatar size in px. An omitted size follows the nearest size context through the dimension map, 24 at 14, 32 at 16 and 44 at 18, else 32.",
    },
    {
      name: "fallbackDelay",
      type: "string",
      default: "0",
      description:
        "Milliseconds to wait before showing AvatarFallback while AvatarImage is still loading. Exposed as the fallback-delay attribute.",
    },
  ],
  variants: {
    size: ["16", "24", "32", "44", "72", "80"],
    feature: [
      "basic",
      "badge",
      "avatar-group",
      "avatar-group-count",
      "avatar-group-add",
      "sizes",
      "dropdown",
      "rtl",
    ],
  },
  sizeRelations: {
    axis: "size",
    anchor: "avatarDimension",
    relations: {
      avatarDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "16": "--dimension-16",
          "24": "--dimension-24",
          "32": "--dimension-32",
          "44": "--dimension-44",
          "72": "--dimension-72",
          "80": "--dimension-80",
        },
      },
      fallbackTypography: {
        kind: "typography-style",
        family: "label",
        progression: "nondecreasing",
        values: {
          "16": "label-12-style",
          "24": "label-12-style",
          "32": "label-14-style",
          "44": "label-16-style",
          "72": "label-24-style",
          "80": "label-24-style",
        },
        note: "Avatar fallback typography intentionally shares the label-12 tier at 16/24 and the label-24 tier at 72/80.",
      },
      badgeDot: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "16": "--dimension-6",
          "24": "--dimension-8",
          "32": "--dimension-10",
          "44": "--dimension-12",
          "72": "--dimension-16",
          "80": "--dimension-20",
        },
        note: "Avatar supplies the direct Badge dot geometry; non-dot composed badges are hidden at size 16 rather than assigned a zero-size relation.",
      },
    },
    context: {
      participates: true,
      fallback: "32",
      governs: "the avatar frame, its fallback initials and the badge dot geometry",
      markers: ['.avatar[data-size="{size}"]'],
      // A dimension axis: it reads the text context through the map and never sets one.
      boundary: "none",
      map: { "14": "24", "16": "32", "18": "44" },
    },
  },
  defaults: {
    size: "32",
    fallback: "NA",
  },
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  markup: {
    composition: [
      "Avatar (.avatar)",
      "AvatarImage (.avatar__image)",
      "AvatarFallback (.avatar__fallback)",
      "Badge — compose <n-badge> as a child of the avatar; the avatar supplies the --badge-* anchor contract.",
      "AvatarGroup is implemented by the Avatar Group recipe and shares the .avatar-group class API.",
      "AvatarGroupCount maps to .avatar-group__count.",
    ],
    compositionTrees: [
      {
        name: "Avatar",
        lines: [
          "Avatar",
          "├── AvatarImage",
          "├── AvatarFallback",
          "└── Badge (composed n-badge)",
        ],
      },
      {
        name: "AvatarGroup",
        lines: [
          "AvatarGroup",
          "├── Avatar",
          "│   ├── AvatarImage",
          "│   └── AvatarFallback",
          "├── Avatar",
          "│   ├── AvatarImage",
          "│   └── AvatarFallback",
          "└── AvatarGroupCount",
        ],
      },
    ],
    featureCoverage: [
      "basic",
      "badge",
      "avatar-group",
      "avatar-group-count",
      "avatar-group-add",
      "sizes",
      "dropdown",
      "rtl",
    ],
  },
  slots: [
    {
      name: "image",
      description:
        "Optional custom AvatarImage markup. Use an img.avatar__image.",
      className: "avatar__image",
      element: "img",
    },
    {
      name: "fallback",
      description:
        "Optional custom AvatarFallback markup. Use span.avatar__fallback.",
      className: "avatar__fallback",
      element: "span",
    },
  ],
  tokens: {},
  states: ["default", "starting-style"],
  capabilities: {
    media: {
      kind: "image",
      fallback: "text",
      loadingStatus: ["idle", "loading", "loaded", "error"],
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      reducedMotion: "instant",
    },
  },
  previewCss: `
.avatar-example__row {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-8);
}
  `,
  accessibility: {
    ariaRequirements: [
      "AvatarImage renders as a native <img>; alt must name the represented person/account or be empty only when nearby text supplies the name.",
      "AvatarFallback remains visible text while the image is unavailable. Use surrounding labels when initials alone are ambiguous.",
      "A composed n-badge carries its own accessibility: set its label prop for meaningful status, leave it empty for decorative dots (n-badge then renders aria-hidden).",
      "Avatar used as a dropdown trigger must be a native button or be placed inside a native trigger from Dropdown Menu.",
    ],
  },
  semantics: {
    root: {
      element: "span or n-avatar",
      class: "avatar",
      requiredAttributes: ["data-image-status"],
    },
    image: {
      element: "img",
      class: "avatar__image",
      requiredAttributes: ["src", "alt"],
    },
    fallback: {
      element: "span",
      class: "avatar__fallback",
    },
  },
  constraints: [
    "Use .avatar for the root, .avatar__image for the image, and .avatar__fallback for fallback content.",
    "Boolean transition state must use a presence attribute on .avatar__image: data-starting-style, held for the whole loading step so the image appears once, fading in, when it has loaded. A failed image was never visible and leaves with no exit. Loading status is non-boolean and therefore uses data-image-status='idle|loading|loaded|error'.",
    "Avatar does not expose a badge or status prop. Status dots, counts, and icon badges are composed with n-badge; the avatar supplies the --badge-* anchor contract per size.",
    "Do not introduce Avatar-only semantic tokens. Use existing dimension, background, foreground, action, shape, spacing, and motion semantics.",
    "Reduced motion collapses Avatar image transition duration to 0ms.",
  ],
  examples: [
    {
      id: "default",
      title: "Basic",
      group: "Avatar",
      props: { src: "/assets/placeholders/avatars/green.png", alt: "Green avatar", fallback: "GA" },
      html: "<span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" data-starting-style><span class=\"avatar__fallback\" hidden>GA</span></span>",
      webComponentHtml: "<n-avatar src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"></n-avatar>",
    },
    {
      id: "fallback",
      title: "Fallback",
      group: "Avatar",
      props: { fallback: "GA" },
      html: "<span class=\"avatar\" data-size=\"32\" data-image-status=\"idle\"><span class=\"avatar__fallback\">GA</span></span>",
      webComponentHtml: "<n-avatar fallback=\"GA\" alt=\"Green avatar\"></n-avatar>",
    },
    {
      id: "badge",
      title: "Badge",
      group: "Badge",
      props: { src: "/assets/placeholders/avatars/pink.png", alt: "Pink avatar", fallback: "PA" },
      html: "<span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/pink.png\" alt=\"Pink avatar\"><span class=\"avatar__fallback\" hidden>PA</span><span class=\"badge badge--available badge--border\" data-kind=\"dot\" data-tone=\"available\" data-placement=\"bottom-end\" data-border=\"true\" aria-label=\"Online\"></span></span>",
      webComponentHtml: "<n-avatar src=\"/assets/placeholders/avatars/pink.png\" alt=\"Pink avatar\" fallback=\"PA\"><n-badge kind=\"dot\" tone=\"available\" placement=\"bottom-end\" label=\"Online\" border></n-badge></n-avatar>",
    },
    {
      id: "badge-icon",
      title: "Badge with Icon",
      group: "Badge",
      props: { src: "/assets/placeholders/avatars/yellow.png", alt: "Yellow avatar", fallback: "YA" },
      html: "<span class=\"avatar\" data-size=\"72\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/yellow.png\" alt=\"Yellow avatar\"><span class=\"avatar__fallback\" hidden>YA</span><span class=\"badge badge--primary badge--border\" data-kind=\"icon\" data-tone=\"primary\" data-placement=\"bottom-end\" data-border=\"true\" aria-label=\"Add collaborator\"><span class=\"icon\" aria-hidden=\"true\">add</span></span></span>",
      webComponentHtml: "<n-avatar size=\"72\" src=\"/assets/placeholders/avatars/yellow.png\" alt=\"Yellow avatar\" fallback=\"YA\"><n-badge kind=\"icon\" icon=\"add\" tone=\"primary\" placement=\"bottom-end\" label=\"Add collaborator\" border></n-badge></n-avatar>",
    },
    {
      id: "avatar-group",
      title: "Avatar Group",
      group: "Group",
      props: { size: "32" },
      html: "<div class=\"avatar-group\" aria-label=\"Team members\"><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/chloe.png\" alt=\"Chloe\"><span class=\"avatar__fallback\" hidden>Chloe</span></span><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/sarang.png\" alt=\"Sarang\"><span class=\"avatar__fallback\" hidden>Sarang</span></span><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/sarang.png\" alt=\"Sarang\"><span class=\"avatar__fallback\" hidden>Sarang</span></span></div>",
      webComponentHtml: "<n-avatar-group label=\"Team members\" src=\"/assets/placeholders/avatars/nana.png,/assets/placeholders/avatars/chloe.png,/assets/placeholders/avatars/sarang.png\" alt=\"Nana,Chloe,Sarang\" items=\"Nana,Chloe,Sarang\"></n-avatar-group>",
    },
    {
      id: "avatar-group-count",
      title: "Avatar Group Count",
      group: "Group",
      props: { size: "32" },
      html: "<div class=\"avatar-group\" aria-label=\"Team members\"><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/chloe.png\" alt=\"Chloe\"><span class=\"avatar__fallback\" hidden>Chloe</span></span><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/sarang.png\" alt=\"Sarang\"><span class=\"avatar__fallback\" hidden>Sarang</span></span><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/sarang.png\" alt=\"Sarang\"><span class=\"avatar__fallback\" hidden>Sarang</span></span><span class=\"avatar-group__count\" aria-label=\"3 additional people\">+3</span></div>",
      webComponentHtml: "<n-avatar-group label=\"Team members\" src=\"/assets/placeholders/avatars/nana.png,/assets/placeholders/avatars/chloe.png,/assets/placeholders/avatars/sarang.png\" alt=\"Nana,Chloe,Sarang\" items=\"Nana,Chloe,Sarang\" count=\"+3\" count-label=\"3 additional people\"></n-avatar-group>",
    },
    {
      id: "avatar-group-add",
      title: "Avatar Group Add",
      group: "Group",
      props: { size: "32" },
      html: "<div class=\"avatar-group\" aria-label=\"Team members\"><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/chloe.png\" alt=\"Chloe\"><span class=\"avatar__fallback\" hidden>Chloe</span></span><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/sarang.png\" alt=\"Sarang\"><span class=\"avatar__fallback\" hidden>Sarang</span></span><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/sarang.png\" alt=\"Sarang\"><span class=\"avatar__fallback\" hidden>Sarang</span></span><span class=\"avatar-group__count\" aria-label=\"Add team member\"><span class=\"icon\" aria-hidden=\"true\">add</span></span></div>",
      webComponentHtml: "<n-avatar-group label=\"Team members\" src=\"/assets/placeholders/avatars/nana.png,/assets/placeholders/avatars/chloe.png,/assets/placeholders/avatars/sarang.png\" alt=\"Nana,Chloe,Sarang\" items=\"Nana,Chloe,Sarang\" count-label=\"Add team member\" icon=\"add\"></n-avatar-group>",
    },
    {
      id: "sizes",
      title: "Sizes",
      group: "Sizes",
      props: { size: "32" },
      html: "<div class=\"avatar-example__row\"><span class=\"avatar\" data-size=\"16\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\"><span class=\"avatar__fallback\" hidden>GA</span></span><span class=\"avatar\" data-size=\"24\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\"><span class=\"avatar__fallback\" hidden>GA</span></span><span class=\"avatar\" data-size=\"32\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\"><span class=\"avatar__fallback\" hidden>GA</span></span><span class=\"avatar\" data-size=\"44\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\"><span class=\"avatar__fallback\" hidden>GA</span></span><span class=\"avatar\" data-size=\"72\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\"><span class=\"avatar__fallback\" hidden>GA</span></span><span class=\"avatar\" data-size=\"80\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\"><span class=\"avatar__fallback\" hidden>GA</span></span></div>",
      webComponentHtml: "<div class=\"avatar-example__row\"><n-avatar size=\"16\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"></n-avatar><n-avatar size=\"24\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"></n-avatar><n-avatar size=\"32\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"></n-avatar><n-avatar size=\"44\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"></n-avatar><n-avatar size=\"72\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"></n-avatar><n-avatar size=\"80\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"></n-avatar></div>",
    },
    {
      id: "dropdown",
      title: "Dropdown",
      group: "Dropdown",
      props: { src: "/assets/placeholders/avatars/green.png", alt: "Green avatar", fallback: "GA" },
      html: "<button class=\"avatar avatar--trigger\" data-size=\"32\" data-image-status=\"loaded\" type=\"button\" aria-haspopup=\"menu\" aria-expanded=\"false\" aria-label=\"Open user menu\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"\"><span class=\"avatar__fallback\" hidden>GA</span></button>",
      webComponentHtml: "<button class=\"avatar avatar--trigger\" data-size=\"32\" data-image-status=\"loaded\" type=\"button\" aria-haspopup=\"menu\" aria-expanded=\"false\" aria-label=\"Open user menu\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"\"><span class=\"avatar__fallback\" hidden>GA</span></button>",
    },
    {
      id: "rtl",
      title: "RTL",
      group: "Direction",
      props: { src: "/assets/placeholders/avatars/green.png", alt: "Green avatar", fallback: "GA" },
      html: "<div dir=\"rtl\"><span class=\"avatar\" data-size=\"44\" data-image-status=\"loaded\"><img class=\"avatar__image\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\"><span class=\"avatar__fallback\" hidden>GA</span><span class=\"badge badge--available\" data-kind=\"dot\" data-tone=\"available\" data-placement=\"bottom-end\" aria-label=\"Online\"></span></span></div>",
      webComponentHtml: "<div dir=\"rtl\"><n-avatar size=\"44\" src=\"/assets/placeholders/avatars/green.png\" alt=\"Green avatar\" fallback=\"GA\"><n-badge kind=\"dot\" tone=\"available\" placement=\"bottom-end\" label=\"Online\"></n-badge></n-avatar></div>",
    },
  ],
});

export class NAvatar extends NanaosElement {
  static readonly tag = "n-avatar";

  @property() src = "";
  @property() alt = "";
  @property() fallback = "NA";
  /** Omitted follows the nearest size context through the map (24/32/44), else 32. */
  @property({ reflect: true }) size?: AvatarSize;
  @property({ attribute: "fallback-delay" }) fallbackDelay = "0";

  @state() private imageStatus: AvatarImageStatus = "idle";
  @state() private showFallback = true;

  private fallbackTimer = 0;

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.resetImageState();
    else if (changed.has("src")) this.handleSourceChange();
    this.syncHost();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.clearTimers();
  }

  protected handleSourceChange(): void {
    this.resetImageState();
  }

  protected syncHost(): void {
    const size = this.normalizedSize();
    const imageStatus = this.normalizedImageStatus(this.imageStatus);

    this.host.classList.add("avatar");
    // An omitted size writes no marker: the avatar reads --size-context through its map.
    if (size === undefined) this.host.removeAttribute("data-size");
    else this.host.setAttribute("data-size", size);
    this.host.setAttribute("data-image-status", imageStatus);
  }

  private normalizedSize(): AvatarSize | undefined {
    if (this.size == null) return undefined;
    return AVATAR_SIZES.includes(this.size) ? this.size : "32";
  }

  private normalizedImageStatus(value: string): AvatarImageStatus {
    return AVATAR_IMAGE_STATUSES.includes(value) ? (value as AvatarImageStatus) : "idle";
  }

  private numericFallbackDelay(): number {
    const delay = Number(this.fallbackDelay);
    return Number.isFinite(delay) && delay > 0 ? delay : 0;
  }

  private clearTimers(): void {
    if (this.fallbackTimer) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = 0;
    }
  }

  private resetImageState(): void {
    this.clearTimers();
    if (!this.src) {
      this.imageStatus = "idle";
      this.showFallback = true;
      return;
    }

    this.imageStatus = "loading";
    const delay = this.numericFallbackDelay();
    this.showFallback = delay === 0;
    if (delay > 0) {
      this.fallbackTimer = window.setTimeout(() => {
        this.showFallback = this.imageStatus !== "loaded";
        this.fallbackTimer = 0;
      }, delay);
    }
  }

  // A picture the avatar no longer shows (one a new src replaced) can still
  // report its load or failure; only the drawn picture moves the steps.
  private isDrawnImage(event: Event): boolean {
    return (event.currentTarget as Node | null)?.parentNode === this;
  }

  // Loaded: the fallback goes and the picture loses data-starting-style, so its
  // opacity goes from 0 to 1 once, on --enter-150 (at once under reduced motion).
  // The hidden picture's style is read first, so the browser holds it at
  // opacity 0 before the attribute comes off, and it fades in once even when it
  // was complete before its first frame, as from the cache.
  private handleImageLoad = (event: Event): void => {
    if (!this.isDrawnImage(event)) return;
    void getComputedStyle(event.currentTarget as HTMLImageElement).opacity;
    this.clearTimers();
    this.imageStatus = "loaded";
    this.showFallback = false;
  };

  // Failed: the picture was never visible, so it is removed at once with no
  // exit, and the fallback stays or shows.
  private handleImageError = (event: Event): void => {
    if (!this.isDrawnImage(event)) return;
    this.clearTimers();
    this.imageStatus = "error";
    this.showFallback = true;
  };

  render() {
    // The picture is drawn while there is a source, until it fails. It carries
    // data-starting-style for its whole loading step, so it is at opacity 0
    // from its first frame. Each src draws a picture of its own (keyed), so a
    // new src starts again at 0 rather than fading the old picture out.
    const image = this.src && this.imageStatus !== "error"
      ? keyed(this.src, html`<img class="avatar__image" src=${this.src} alt=${this.alt} data-starting-style=${ifDefined(this.imageStatus === "loading" ? "" : undefined)} @load=${this.handleImageLoad} @error=${this.handleImageError}>`)
      : nothing;
    const fallback = html`<span class="avatar__fallback" ?hidden=${!this.showFallback}>${this.fallback}</span>`;

    // Image and fallback are direct host children (no wrappers), so
    // `border-radius: inherit` and the .avatar grid `stack` placement reach
    // .avatar__image. Authored children (e.g. <n-badge>) follow them.
    return html`${image}${fallback}${this.slotted()}`;
  }
}
