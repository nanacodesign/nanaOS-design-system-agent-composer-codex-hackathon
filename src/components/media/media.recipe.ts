import { html, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { mediaProgressValue, renderMediaProgress } from "../../capabilities/media/progress";
import { defineRecipe } from "../../capabilities/recipe";
import { MEDIA_DEFAULTS, normalizeMediaOptions, mediaRatio, captureMediaFit, updateMediaFit, type MediaOptions } from "./media.mjs";

const mediaRecipe = defineRecipe({
  "name": "Media",
  "slug": "media",
  "reconciliation": {
    "signals": ["media", "image-frame", "responsive-image", "video-frame", "figure"]
  },
  "tag": "n-media",
  "description": "One native image, picture, or video with shared sizing, fit, alignment, and captions.",
  "version": "2.0.0",
  "source": "src/components/media/media.recipe.ts",
  "summary": "Reusable media presentation for standalone visuals, Gallery, and Carousel.",
  "props": [
    {
      "name": "sizing",
      "type": [
        "width",
        "height",
        "stretch"
      ],
      "default": "width",
      "description": "width preserves proportions within the selected width; height sets visual height; stretch fills an allocated item height while keeping captions outside the frame. Without an allocated height, stretch preserves source proportions."
    },
    {
      "name": "width",
      "type": [
        "full",
        "240",
        "320",
        "480",
        "720"
      ],
      "default": "full",
      "description": "Width and stretch display size from container tokens, capped to available width. full fills the available width."
    },
    {
      "name": "height",
      "type": [
        "240",
        "320",
        "480"
      ],
      "default": "320",
      "description": "Height-mode visual size from container tokens; narrow containers scale both dimensions down."
    },
    {
      "name": "ratio",
      "type": [
        "auto",
        "16-9",
        "3-2",
        "1-1"
      ],
      "default": "auto",
      "description": "auto preserves source proportions; the other values select shared Media Frame ratios."
    },
    {
      "name": "fit",
      "type": [
        "contain",
        "cover"
      ],
      "default": "contain",
      "description": "contain shows the whole visual; cover crops to fill an explicit frame."
    },
    {
      "name": "objectPosition",
      "type": [
        "center",
        "top",
        "bottom",
        "left",
        "right"
      ],
      "default": "center",
      "description": "Position the image or video inside its frame, independently of figure alignment."
    },
    {
      "name": "align",
      "type": [
        "start",
        "center",
        "end"
      ],
      "default": "center",
      "description": "Place the whole figure within the available width."
    },
    {
      "name": "borderRadius",
      "type": [
        "0",
        "4",
        "8",
        "12",
        "16",
        "24",
        "32",
        "64"
      ],
      "default": "16",
      "description": "Visual surface radius from semantic border-radius tokens. Captions remain unclipped. Inside a Content Layout that sets a border-radius, the layout's value is painted."
    },
    {
      "name": "captionAlign",
      "type": [
        "start",
        "center",
        "end"
      ],
      "default": "center",
      "description": "Align caption text independently from the visual."
    },
    {
      "name": "hairline",
      "type": "boolean",
      "default": true,
      "description": "Draw the floating-surface keyline (1px --border-a10) inside the frame, above the visual, so an image whose own background matches the page keeps its edge in both themes. The frame box does not change. hairline=\"false\" removes it for artwork that should sit directly on the page."
    },
    {
      "name": "progress",
      "type": "string",
      "default": "",
      "description": "How much of the visual's file has been uploaded, from 0 to 100. Set, the visual rests grey and a 40 Progress ring over its centre shows the percentage; empty shows the visual as it is. The product sets it while it transfers the file and clears it when the file has arrived. The ring says the percentage, so a caption need not repeat it. When the browser cannot draw the file yet (an HEIC photo outside Safari, an upload seen from another device, a page reloaded mid-upload), put <n-skeleton shape=\"inherit\"> where the visual goes: it fills the frame, takes its corners and pulses under the ring."
    },
    {
      "name": "progressLabel",
      "attribute": "progress-label",
      "type": "string",
      "default": "Uploading",
      "description": "Accessible name of the progress ring, such as Uploading or Uploading cover.jpg. The HTML attribute is progress-label."
    }
  ],
  "variants": {
    "sizing": [
      "width",
      "height",
      "stretch"
    ],
    "width": [
      "full",
      "240",
      "320",
      "480",
      "720"
    ],
    "height": [
      "240",
      "320",
      "480"
    ],
    "ratio": [
      "auto",
      "16-9",
      "3-2",
      "1-1"
    ],
    "fit": [
      "contain",
      "cover"
    ],
    "objectPosition": [
      "center",
      "top",
      "bottom",
      "left",
      "right"
    ],
    "align": [
      "start",
      "center",
      "end"
    ],
    "borderRadius": [
      "0",
      "4",
      "8",
      "12",
      "16",
      "24",
      "32",
      "64"
    ],
    "captionAlign": [
      "start",
      "center",
      "end"
    ]
  },
  "defaults": {
    "sizing": "width",
    "width": "full",
    "height": "320",
    "ratio": "auto",
    "fit": "contain",
    "objectPosition": "center",
    "align": "center",
    "borderRadius": "16",
    "captionAlign": "center",
    "hairline": true,
    "progress": "",
    "progressLabel": "Uploading"
  },
  "slots": [
    {
      "name": "default",
      "description": "One native img, picture, or video. Preserve native dimensions, alternatives, controls and tracks.",
      "className": "media__frame",
      "element": "div"
    },
    {
      "name": "caption",
      "description": "Optional visible caption; video timed text remains in native track elements.",
      "className": "media__caption",
      "element": "figcaption"
    },
    {
      "name": "image",
      "description": "The picture a composing component forwards with its own slot name (Hover Card's image slot); drawn in the frame like default content.",
      "className": "media__frame",
      "element": "div"
    }
  ],
  "playgroundModes": [
    {
      "value": "image",
      "label": "Image example"
    },
    {
      "value": "video",
      "label": "Video example"
    }
  ],
  "tokens": {},
  "states": [
    "default"
  ],
  "capabilities": {
    "media": {
      "frameRatios": [
        "16-9",
        "3-2",
        "1-1"
      ],
      "nativeControls": true
    }
  },
  "accessibility": {
    "ariaRequirements": [
      "Images retain meaningful alt text, or empty alt for decoration.",
      "Native video retains controls, an accessible name, and timed captions where required.",
      "A visible figure caption does not replace timed video captions.",
      "While progress is set the figure is aria-busy and the ring is a progressbar named by progressLabel with its value; the grey visual keeps its alternative text."
    ]
  },
  "semantics": {
    "root": {
      "element": "figure",
      "class": "media"
    },
    "frame": {
      "element": "div",
      "class": "media__frame"
    },
    "caption": {
      "element": "figcaption",
      "class": "media__caption"
    }
  },
  "constraints": [
    "Gallery and Carousel consume public Media props without targeting its anatomy.",
    "Width and height props select display tokens; native dimensions describe the source.",
    "stretch fills allocated block space through the public sizing prop; fit independently controls contain or cover.",
    "Missing dimensions reserve a 16:9 frame until native metadata becomes available.",
    "A page's Open Graph image (og:image, 1200 x 630, about 1.91:1) shows at ratio 16-9 with fit cover, which trims about 3% from each side; nanaOS keeps no separate Open Graph ratio.",
    "Captions never change the requested visual height.",
    "hairline reuses --border-a10, the keyline every floating surface pairs with its shadow; it adds no token and no layout size.",
    "No new semantic or component tokens are introduced.",
    "progress shows a file still arriving: the visual greys (--interaction-media-rest-grayscale) under the shared media progress layer (src/capabilities/media/progress.ts), the 40 Progress ring on a round default-surface plate. Media keeps the ring because its caption is optional, so nothing else may say how far the file is; Card has no ring, since its words say it (media-loading). With no visual the browser can draw yet, a Skeleton (shape inherit) stands in the visual's place: it fills the frame and takes its corners as a visual does, and pulses with the shared Loading pulse under the ring."
  ],
  "examples": [
    {
      "id": "image",
      "title": "Image",
      "group": "Media",
      "props": {},
      "html": "<figure class=\"media\" data-hairline><div class=\"media__frame\" style=\"aspect-ratio:4 / 3\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"></div><figcaption class=\"media__caption\">Image</figcaption></figure>",
      "webComponentHtml": "<n-media><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"><span slot=\"caption\">Image</span></n-media>"
    },
    {
      "id": "video",
      "title": "Native video",
      "group": "Media",
      "props": {},
      "html": "<figure class=\"media\" data-hairline><div class=\"media__frame\" style=\"aspect-ratio:16 / 9\"><video controls playsinline width=\"960\" height=\"540\" preload=\"metadata\" poster=\"/assets/placeholders/media/objects-loop-poster.jpg\" aria-label=\"Objects video\"><source src=\"/assets/placeholders/media/objects-loop.mp4\" type=\"video/mp4\"></video></div><figcaption class=\"media__caption\">Native video</figcaption></figure>",
      "webComponentHtml": "<n-media><video controls playsinline width=\"960\" height=\"540\" preload=\"metadata\" poster=\"/assets/placeholders/media/objects-loop-poster.jpg\" aria-label=\"Objects video\"><source src=\"/assets/placeholders/media/objects-loop.mp4\" type=\"video/mp4\"></video><span slot=\"caption\">Native video</span></n-media>"
    },
    {
      "id": "picture",
      "title": "Responsive picture",
      "group": "Media",
      "props": {},
      "html": "<figure class=\"media\" data-hairline><div class=\"media__frame\" style=\"aspect-ratio:4 / 3\"><picture><source media=\"(min-width: 600px)\" srcset=\"/assets/placeholders/media/object-pink-macaron.webp\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"></picture></div><figcaption class=\"media__caption\">Responsive picture</figcaption></figure>",
      "webComponentHtml": "<n-media><picture><source media=\"(min-width: 600px)\" srcset=\"/assets/placeholders/media/object-pink-macaron.webp\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"></picture><span slot=\"caption\">Responsive picture</span></n-media>"
    },
    {
      "id": "height",
      "title": "Equal visual height",
      "group": "Media",
      "props": {
        "sizing": "height",
        "height": "240"
      },
      "html": "<figure class=\"media\" data-hairline data-sizing=\"height\" data-height=\"240\" style=\"inline-size:min(var(--container-full),var(--container-320))\"><div class=\"media__frame\" style=\"aspect-ratio:4 / 3\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"></div><figcaption class=\"media__caption\">Equal visual height</figcaption></figure>",
      "webComponentHtml": "<n-media sizing=\"height\" height=\"240\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"><span slot=\"caption\">Equal visual height</span></n-media>"
    },
    {
      "id": "cover",
      "title": "Cropped square",
      "group": "Media",
      "props": {
        "ratio": "1-1",
        "fit": "cover"
      },
      "html": "<figure class=\"media\" data-hairline data-ratio=\"1-1\" data-fit=\"cover\"><div class=\"media__frame\" style=\"aspect-ratio:1\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"></div><figcaption class=\"media__caption\">Cropped square</figcaption></figure>",
      "webComponentHtml": "<n-media ratio=\"1-1\" fit=\"cover\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"><span slot=\"caption\">Cropped square</span></n-media>"
    },
    {
      "id": "no-hairline",
      "title": "No hairline",
      "group": "Media",
      "props": {
        "hairline": "false"
      },
      "html": "<figure class=\"media\"><div class=\"media__frame\" style=\"aspect-ratio:4 / 3\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"></div><figcaption class=\"media__caption\">hairline=\"false\" lets artwork sit directly on the page.</figcaption></figure>",
      "webComponentHtml": "<n-media hairline=\"false\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"><span slot=\"caption\">hairline=\"false\" lets artwork sit directly on the page.</span></n-media>"
    },
    {
      "id": "uploading",
      "title": "Uploading",
      "group": "Media",
      "props": {
        "ratio": "3-2",
        "fit": "cover",
        "progress": "56"
      },
      "html": "<n-media ratio=\"3-2\" fit=\"cover\" progress=\"56\" progress-label=\"Uploading object-pink-macaron.webp\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"><span slot=\"caption\">Uploading</span></n-media>",
      "webComponentHtml": "<n-media ratio=\"3-2\" fit=\"cover\" progress=\"56\" progress-label=\"Uploading object-pink-macaron.webp\"><img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\"><span slot=\"caption\">Uploading</span></n-media>"
    },
    {
      "id": "uploading-skeleton",
      "title": "Uploading, no preview",
      "group": "Media",
      "props": {
        "ratio": "3-2",
        "progress": "56"
      },
      "html": "<div style=\"inline-size: min(var(--container-full), var(--container-320))\"><n-media ratio=\"3-2\" progress=\"56\" progress-label=\"Uploading IMG_0412.heic\"><n-skeleton shape=\"inherit\"></n-skeleton><span slot=\"caption\">IMG_0412.heic, uploading</span></n-media></div>",
      "webComponentHtml": "<div style=\"inline-size: min(var(--container-full), var(--container-320))\"><n-media ratio=\"3-2\" progress=\"56\" progress-label=\"Uploading IMG_0412.heic\"><n-skeleton shape=\"inherit\"></n-skeleton><span slot=\"caption\">IMG_0412.heic, uploading</span></n-media></div>"
    }
  ],
  "playgroundStage": {
    "web": "<n-media sizing=\"{{sizing}}\"{{#sizingWidth}} width=\"{{width}}\"{{/sizingWidth}}{{#sizingStretch}} width=\"{{width}}\"{{/sizingStretch}}{{#sizingHeight}} height=\"{{height}}\"{{/sizingHeight}} ratio=\"{{ratio}}\" fit=\"{{fit}}\" object-position=\"{{objectPosition}}\" align=\"{{align}}\" border-radius=\"{{borderRadius}}\" caption-align=\"{{captionAlign}}\"{{^hairline}} hairline=\"false\"{{/hairline}}>{{#modeImage}}<img src=\"/assets/placeholders/media/object-pink-macaron.webp\" alt=\"Pink macaron on a split pink and pale blue background.\" width=\"1448\" height=\"1086\" loading=\"lazy\" decoding=\"async\">{{/modeImage}}{{#modeVideo}}<video controls playsinline width=\"960\" height=\"540\" preload=\"metadata\" poster=\"/assets/placeholders/media/objects-loop-poster.jpg\" aria-label=\"Objects video\"><source src=\"/assets/placeholders/media/objects-loop.mp4\" type=\"video/mp4\"></video>{{/modeVideo}}<span slot=\"caption\">Media keeps its caption outside the visual frame.</span></n-media>"
  },
  "axisVisibleWhen": {
    "width": {
      "axis": "sizing",
      "values": [
        "width",
        "stretch"
      ]
    },
    "height": {
      "axis": "sizing",
      "values": [
        "height"
      ]
    }
  }
});

export class NMedia extends NanaosElement {
  static readonly tag = "n-media";

  @property({ reflect: true }) sizing: string = "width";
  @property({ reflect: true }) width: string = "full";
  @property({ reflect: true }) height: string = "320";
  @property({ reflect: true }) ratio: string = "auto";
  @property({ reflect: true }) fit: string = "contain";
  @property({ reflect: true }) objectPosition: string = "center";
  @property({ reflect: true }) align: string = "center";
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: MediaOptions["borderRadius"];
  @property({ reflect: true }) captionAlign: string = "center";
  @property({ type: Boolean }) hairline = true;
  /** How much of the file has arrived, 0 to 100; empty shows the visual as it is. */
  @property() progress = "";
  @property({ attribute: "progress-label" }) progressLabel = "Uploading";
  @state() sourceWidth = 16;
  @state() sourceHeight = 9;
  @state() captionPresent = false;
  private observer?: MutationObserver;
  private syncContent = () => {
    const visual = this.host.querySelector<HTMLImageElement | HTMLVideoElement>("img, video");
    const width = Number(visual?.getAttribute("width")) || (visual instanceof HTMLImageElement ? visual.naturalWidth : visual instanceof HTMLVideoElement ? visual.videoWidth : 0);
    const height = Number(visual?.getAttribute("height")) || (visual instanceof HTMLImageElement ? visual.naturalHeight : visual instanceof HTMLVideoElement ? visual.videoHeight : 0);
    this.sourceWidth = width > 0 ? width : 16;
    this.sourceHeight = height > 0 ? height : 9;
    this.captionPresent = Boolean(this.host.querySelector('[slot="caption"]'));
  };
  private normalizedOptions() {
    return normalizeMediaOptions(Object.fromEntries(Object.keys(MEDIA_DEFAULTS).map(key => [key, this[key as keyof NMedia]])));
  }
  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) { captureMediaFit(this.host); this.syncContent(); }
    else if (changed.has("fit")) updateMediaFit(this.host, this.fit);
    const options = this.normalizedOptions();
    const ratio = mediaRatio(options.ratio, this.sourceWidth, this.sourceHeight);
    this.style.inlineSize = options.sizing === "height" ? `calc(var(--container-${options.height}) * ${ratio})` : "";
  }
  override connectedCallback() {
    super.connectedCallback();
    this.host.addEventListener("load", this.syncContent, true);
    this.host.addEventListener("loadedmetadata", this.syncContent, true);
    this.observer = new MutationObserver(this.syncContent);
    this.observer.observe(this.host, { childList: true, subtree: true, attributes: true, attributeFilter: ["width", "height", "slot", "src"] });
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.observer?.disconnect();
    this.host.removeEventListener("load", this.syncContent, true);
    this.host.removeEventListener("loadedmetadata", this.syncContent, true);
  }
  render() {
    const options = this.normalizedOptions();
    const ratio = mediaRatio(options.ratio, this.sourceWidth, this.sourceHeight);
    const frameRatio = options.ratio === "auto" ? String(ratio) : `var(--media-frame-ratio-${options.ratio})`;
    const progress = mediaProgressValue(this.progress);
    return html`<figure class="media" data-sizing=${options.sizing} data-width=${options.width} data-height=${options.height} data-ratio=${options.ratio} data-fit=${options.fit} data-object-position=${options.objectPosition} data-align=${options.align} data-radius=${options.borderRadius} data-caption-align=${options.captionAlign} data-hairline=${ifDefined(this.hairline ? "" : undefined)} data-progress=${ifDefined(progress ?? undefined)} aria-busy=${ifDefined(progress === null ? undefined : "true")}><div class="media__frame" style=${styleMap({ aspectRatio: frameRatio })}>${this.slotted()}${this.slotted("image")}${renderMediaProgress(progress, this.progressLabel)}</div><figcaption class="media__caption" ?hidden=${!this.captionPresent}>${this.slotted("caption")}</figcaption></figure>`;
  }
}
