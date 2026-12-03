import assert from "node:assert/strict";
import { test } from "node:test";
import { renderConfigurationChoice } from "../src/patterns/configuration/configuration.mjs";

// An exclusive choice of two to six values is a Toggle Group, seven or more a
// Select. Neither label length nor width decides: a 40-character budget once
// turned Sign In's five kinds into a Select in a wide Playground, and a narrow
// Field now wraps the Toggle Group onto joined rows.

const tag = (markup) => markup.match(/^<(n-[a-z-]+)/)?.[1];

test("Sign In's five kinds render a grouped, filled Toggle Group that wraps onto joined rows", () => {
  const markup = renderConfigurationChoice({
    options: ["sign-in-or-up", "sign-in", "sign-up", "forgot-password", "reset-password"],
    value: "sign-in-or-up",
    attributes: { "data-prop": "kind" },
  });
  assert.equal(tag(markup), "n-toggle-group");
  assert.doesNotMatch(markup, /data-configuration-choice/);
  assert.match(markup, / layout="grouped" surface="filled" overflow="joined"/);
});

test("two to six values are a Toggle Group however long their labels are", () => {
  for (let count = 2; count <= 6; count += 1) {
    const options = Array.from({ length: count }, (_, index) => `a-very-long-choice-label-${index}`);
    assert.equal(tag(renderConfigurationChoice({ options, value: options[0] })), "n-toggle-group", `${count} values`);
  }
});

test("seven or more values, and a single value, are a Select", () => {
  const seven = ["1", "2", "3", "4", "5", "6", "7"];
  assert.equal(tag(renderConfigurationChoice({ options: seven, value: "1" })), "n-select");
  assert.doesNotMatch(renderConfigurationChoice({ options: seven, value: "1" }), /overflow=/);
  assert.equal(tag(renderConfigurationChoice({ options: ["only"], value: "only" })), "n-select");
});

test("a character budget passed by an old caller changes nothing", () => {
  const options = ["sign-in-or-up", "sign-in", "sign-up", "forgot-password", "reset-password"];
  assert.equal(tag(renderConfigurationChoice({ options, value: options[0], maxCharacters: 11 })), "n-toggle-group");
});
