// nanaOS-authored motion vocabulary. These are reusable geometry treatments,
// not component states, activation rules, or a second set of timing tokens.
const preset = (label, description, enter, exit = enter, category = "presence", phases = ["enter", "exit"]) => Object.freeze({
  label, description, category, phases: Object.freeze(phases),
  intents: Object.freeze({ enter, exit }),
});

export const transitionPresets = Object.freeze({
  fade: preset("Fade", "Change visibility without moving the surface.", "enter-200", "exit-200"),
  rise: preset("Rise", "Approach from the block end using existing spacing geometry.", "enter-200", "exit-200"),
  slide: preset("Slide", "Move along the inline reading direction; back reverses the journey.", "enter-300", "exit-300"),
  zoom: preset("Zoom", "Expand a surface from a small measured inset.", "enter-200", "exit-150"),
  pop: preset("Pop", "Scale a compact surface in with a spring overshoot, then leave quickly.", "emphasis-350", "exit-150", "feedback"),
  blur: preset("Blur", "Resolve a small content fragment through the existing blur token.", "enter-200", "exit-150"),
  reveal: preset("Reveal", "Uncover a surface along the inline reading direction.", "enter-300", "exit-300"),
  flip: preset("Flip", "Turn a compact status or glyph through a quarter rotation.", "enter-150", "exit-150"),
  shake: preset("Shake", "Give one bounded attention cue while preserving the actual error state.", "emphasis-500", "emphasis-500", "feedback", ["enter"]),
});

const composition = (label, description, intents) => Object.freeze({ label, description, intents: Object.freeze(intents) });
export const transitionCompositions = Object.freeze({
  swap: composition("Swap", "Exit, commit content once, then enter the same host.", ["exit-200", "enter-200"]),
  layout: composition("Layout", "Interpolate a measured box after an application-owned layout change.", ["move-300"]),
  sequence: composition("Sequence", "Play finite transitions in authored order without arbitrary delay values.", ["enter-200"]),
  view: composition("View Transition", "Coordinate a same-document update with the browser snapshot lifecycle.", ["view-transition-300"]),
  confetti: composition("Confetti", "Burst spectrum marks from an element on a rare success, then let them fall and fade.", ["emphasis-500", "exit-200"]),
  carry: composition("Carry", "Carry a flyer from one measured box to another along a soft arc, timed by its travel like the shared transform.", ["shared-transform-300", "shared-transform-750"]),
});
