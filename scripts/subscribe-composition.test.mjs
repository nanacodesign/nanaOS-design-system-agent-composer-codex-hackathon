import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveSubscribeComposition } from "../src/patterns/subscribe/subscribe-composition.mjs";
import {
  normalizeTextComposition,
  renderTextCompositionMarkup,
} from "../src/patterns/text-composition/text-composition.mjs";
import compact from "../src/patterns/subscribe/subscribe-consent-compact.composition.json" with { type: "json" };
import baseline from "../src/patterns/subscribe/subscribe-consent.composition.json" with { type: "json" };
import spacious from "../src/patterns/subscribe/subscribe-consent-spacious.composition.json" with { type: "json" };

test("saved Subscribe Registry records match the shared capability at every size", () => {
  for (const record of [compact, baseline, spacious]) {
    const size = record.slots.find(({ role }) => role === "body").size;
    const saved = normalizeTextComposition(record);
    const resolved = resolveSubscribeComposition(size);
    assert.equal(resolved.id, saved.id);
    assert.equal(resolved.gap, saved.gap);
    assert.deepEqual(resolved.lines, saved.lines);
    assert.deepEqual(resolved.slots, saved.slots);
    assert.deepEqual(resolved.copy, saved.copy);
    assert.equal(renderTextCompositionMarkup(resolved), renderTextCompositionMarkup(saved));
  }
});

test("resolved Subscribe compositions retain consent identity and omit it without residual markup", () => {
  for (const size of ["14", "16", "18"]) {
    const composition = resolveSubscribeComposition(size);
    const consent = composition.slots.find(({ id }) => id === "consent");
    assert.equal(consent.role, "checkbox");
    assert.equal(consent.size, size);
    assert.equal(consent.props.textForeground, "dim2");
    const visible = renderTextCompositionMarkup(composition);
    assert.match(visible, /data-composition-slot="consent"/);
    assert.match(visible, new RegExp(`data-composition-line="2" data-composition-gap-before="${composition.lines[2].gapBefore}"`));
    const hidden = renderTextCompositionMarkup(composition, { hiddenSlots: ["consent"] });
    assert.doesNotMatch(hidden, /<n-checkbox\b|data-composition-slot="consent"|data-composition-line="2"/);
    assert.match(hidden, /data-composition-slot="headline"/);
    assert.match(hidden, /data-composition-slot="body"/);
  }
});
