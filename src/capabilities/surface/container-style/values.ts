// AUTO-GENERATED from src/foundations/semantics/surface/container-style.json. Do not edit.

export const CONTAINER_STYLE_VALUES = ["outlined","elevated","plain","transparent","filled","filled-hairline"] as const;
export type ContainerStyle = (typeof CONTAINER_STYLE_VALUES)[number];
export const CONTAINER_STYLE_DEFAULT: ContainerStyle = "elevated";
export const CONTAINER_STYLE_TRANSPARENT_VALUES = ["outlined","elevated","transparent"] as const;
export const CONTAINER_STYLE_TRANSPARENT_CAPABILITY = {
  "source": "src/capabilities/surface/container-style/_index.scss",
  "tokenSource": "src/foundations/semantics/surface/container-style.json",
  "attribute": "data-container-surface",
  "values": [
    "outlined",
    "elevated",
    "transparent"
  ],
  "default": "elevated",
  "tokens": {
    "outlined": [
      "--container-outlined-border",
      "--container-outlined-shadow"
    ],
    "elevated": [
      "--container-elevated-border",
      "--container-elevated-shadow"
    ],
    "transparent": [
      "--container-transparent-border",
      "--container-transparent-shadow"
    ]
  }
};
export const CONTAINER_STYLE_TRANSPARENT_PROP = {
  name: "surface",
  attribute: "surface",
  type: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
  default: CONTAINER_STYLE_DEFAULT,
  description: "Shared container surface: outlined uses a border, elevated uses a quiet border and soft shadow, and transparent removes background, border, and shadow. Placement and item styling are independent.",
};
export const CONTAINER_STYLE_PLAIN_VALUES = ["outlined","elevated","plain"] as const;
export const CONTAINER_STYLE_PLAIN_CAPABILITY = {
  "source": "src/capabilities/surface/container-style/_index.scss",
  "tokenSource": "src/foundations/semantics/surface/container-style.json",
  "attribute": "data-container-surface",
  "values": [
    "outlined",
    "elevated",
    "plain"
  ],
  "default": "elevated",
  "tokens": {
    "outlined": [
      "--container-outlined-border",
      "--container-outlined-shadow"
    ],
    "elevated": [
      "--container-elevated-border",
      "--container-elevated-shadow"
    ],
    "plain": [
      "--container-plain-border",
      "--container-plain-shadow"
    ]
  }
};
export const CONTAINER_STYLE_PLAIN_PROP = {
  name: "surface",
  attribute: "surface",
  type: [...CONTAINER_STYLE_PLAIN_VALUES],
  default: CONTAINER_STYLE_DEFAULT,
  description: "Shared container surface: outlined uses a border, elevated uses a quiet border and soft shadow, and plain paints the surface with no border and no shadow. Placement and item styling are independent.",
};
export const CONTAINER_STYLE_FILLED_VALUES = ["outlined","elevated","filled","filled-hairline"] as const;
export const CONTAINER_STYLE_FILLED_CAPABILITY = {
  "source": "src/capabilities/surface/container-style/_index.scss",
  "tokenSource": "src/foundations/semantics/surface/container-style.json",
  "attribute": "data-container-surface",
  "values": [
    "outlined",
    "elevated",
    "filled",
    "filled-hairline"
  ],
  "default": "elevated",
  "tokens": {
    "outlined": [
      "--container-outlined-border",
      "--container-outlined-shadow"
    ],
    "elevated": [
      "--container-elevated-border",
      "--container-elevated-shadow"
    ],
    "filled": [
      "--container-filled-border",
      "--container-filled-shadow"
    ],
    "filled-hairline": [
      "--container-filled-hairline-border",
      "--container-filled-hairline-shadow"
    ]
  }
};
export const CONTAINER_STYLE_FILLED_PROP = {
  name: "surface",
  attribute: "surface",
  type: [...CONTAINER_STYLE_FILLED_VALUES],
  default: CONTAINER_STYLE_DEFAULT,
  description: "Shared container surface: outlined uses a border, elevated uses a quiet border and soft shadow, filled paints the surface with a transparent border of the same width and no shadow, and filled-hairline floats the surface in Dark with the quiet border and no shadow. Placement and item styling are independent.",
};
