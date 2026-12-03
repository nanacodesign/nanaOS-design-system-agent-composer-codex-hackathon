// The character counter's Playground controls, shared by Textarea and Input.
//
// counter sits in the subject's Props after read-only.
// On, the stage and the code carry counter-limit="500", the one limit the
// counter measures against, so an empty field reads 0/500 at once.
// There is no number field: a product writes its own limit. counter-label is
// free text, a hidden value as label and placeholder are. While counter is off
// the stage and the code carry none of the three.
import { propDefinitions } from "../../lib/recipe-shared.mjs";
import {
  recipePropDefault,
  renderBooleanControl,
  renderControlFieldset,
  renderHiddenValueControl,
} from "./controls.mjs";

/** The props the counter controls own; the builders skip them elsewhere. */
export const COUNTER_PLAYGROUND_PROPS = new Set(["counter", "counterLimit", "counterLabel"]);

const COUNTER_PLAYGROUND_LIMIT = "500";

/** A recipe whose field draws the counter. */
export function hasCounterPlayground(recipe) {
  const names = new Set(propDefinitions(recipe).map((prop) => prop.name));
  return [...COUNTER_PLAYGROUND_PROPS].every((name) => names.has(name));
}

export function counterPlaygroundControls(recipe, defaults = {}) {
  const on = defaults.counter === true || defaults.counter === "true";
  const counterLabel = defaults.counterLabel ?? recipePropDefault(recipe, "counterLabel") ?? "";
  return [
    renderControlFieldset("counter", renderBooleanControl("counter", "counter", on), {
      infoNote: `Draws the count and its limit after the field, at its end. Here the limit is counter-limit="${COUNTER_PLAYGROUND_LIMIT}"; a product writes its own. A read-only field draws no counter.`,
    }),
    renderHiddenValueControl("counterLabel", counterLabel),
  ];
}

/** Stage attributes, written only while counter is on. */
export function counterPlaygroundAttributes() {
  return `{{#counter}} counter counter-limit="${COUNTER_PLAYGROUND_LIMIT}"{{#counterLabel}} counter-label="{{counterLabel}}"{{/counterLabel}}{{/counter}}`;
}

/** Contract entries, each closed by a comma: the caller's entries follow. */
export function counterPlaygroundContractEntries() {
  return `{{#counter}}    "counter": true,\n    "counter-limit": "${COUNTER_PLAYGROUND_LIMIT}",\n    "counter-label": "{{counterLabel}}",\n{{/counter}}`;
}
