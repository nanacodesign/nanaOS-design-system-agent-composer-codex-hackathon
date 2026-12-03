// AUTO-GENERATED from src/foundations/semantics/motion/motion-policy.json. Do not edit.

export const MOTION_POLICY_CONTROLS = Object.freeze({
  "scheme": {
    "attribute": "data-motion-scheme",
    "values": [
      "expressive",
      "standard"
    ],
    "default": "expressive"
  },
  "duration": {
    "attribute": "data-motion-duration",
    "values": [
      "75",
      "100",
      "150"
    ],
    "default": "100",
    "factors": {
      "75": 0.75,
      "100": 1,
      "150": 1.5
    }
  },
  "loopDuration": {
    "attribute": "data-motion-loop-duration",
    "values": [
      "75",
      "100",
      "150"
    ],
    "default": "100",
    "factors": {
      "75": 0.75,
      "100": 1,
      "150": 1.5
    }
  },
  "preference": {
    "attribute": "data-motion-preference",
    "values": [
      "system",
      "reduced",
      "none"
    ],
    "default": "system"
  }
});

export const MOTION_INTENT_CATEGORIES = Object.freeze({
  "enter-150": "presence",
  "enter-200": "presence",
  "enter-300": "presence",
  "enter-500": "presence",
  "exit-150": "presence",
  "exit-200": "presence",
  "exit-300": "presence",
  "overlay-enter-150": "presence",
  "overlay-exit-150": "presence",
  "panel-expand-500": "disclosure",
  "panel-expand-750": "disclosure",
  "panel-collapse-500": "disclosure",
  "move-300": "movement",
  "move-750": "movement",
  "view-transition-300": "movement",
  "shared-transform-300": "movement",
  "shared-transform-750": "movement",
  "scroll-step-420": "movement",
  "scroll-step-1000": "movement",
  "emphasis-350": "feedback",
  "emphasis-500": "feedback",
  "emphasis-650": "feedback",
  "focus-ring-pulse-650": "feedback",
  "focus-ring-move-1000": "feedback",
  "loop-pulse-1500": "loop",
  "loop-spin-500": "loop",
  "loop-spin-750": "loop",
  "loop-spin-1500": "loop",
  "loop-cycle-2000": "loop"
});

/** The default step of each intent family (a family with one step is its own default). */
export const MOTION_INTENT_DEFAULTS = Object.freeze({
  "enter": "enter-200",
  "exit": "exit-200",
  "overlay-enter": "overlay-enter-150",
  "overlay-exit": "overlay-exit-150",
  "panel-expand": "panel-expand-500",
  "panel-collapse": "panel-collapse-500",
  "move": "move-300",
  "view-transition": "view-transition-300",
  "shared-transform": "shared-transform-300",
  "scroll-step": "scroll-step-420",
  "emphasis": "emphasis-500",
  "focus-ring-pulse": "focus-ring-pulse-650",
  "focus-ring-move": "focus-ring-move-1000",
  "loop-pulse": "loop-pulse-1500",
  "loop-spin": "loop-spin-750",
  "loop-cycle": "loop-cycle-2000"
});
