import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveTextCompositionSize,
  resolveTextCompositionSizeValues,
} from "../src/capabilities/text-composition-size.mjs";

const baseline = "g20/headline:24/body:16:dim2/b24;checkbox:16";
const binding = () => ({
  address: baseline,
  baseSize: "16",
  anchor: "body",
  slots: { checkbox: { values: { "14": "14", "16": "16", "18": "18" } } },
  gap: { "14": "16", "16": "20", "18": "24" },
  lines: [{}, {}, { gapBefore: { "14": "20", "16": "24", "18": "28" } }],
});

test("one baseline resolves typography, component sizes, root gap and consent spacing", () => {
  assert.deepEqual(resolveTextCompositionSizeValues(binding()), {
    "14": "g16/headline:20/body:14:dim2/b20;checkbox:14",
    "16": baseline,
    "18": "g24/headline:28/body:18:dim2/b28;checkbox:18",
  });
});

test("explicit line settings stay fixed without a policy while inherited gaps follow the root", () => {
  const source = binding();
  delete source.lines;
  const resolved = resolveTextCompositionSize(source, "14");
  assert.equal(resolved.gap, "16");
  assert.deepEqual(resolved.lineSettings, [{}, {}, { gapBefore: "24" }]);
  assert.equal(resolveTextCompositionSize(source, "18").id, "g24/headline:28/body:18:dim2/checkbox:18");
});

test("line maps scale inline and wrapped spacing without mutating the immutable source", () => {
  const source = binding();
  source.address = "g20/headline:24/body:16:dim2/b24,i8,w6;checkbox:16";
  source.lines[2].inlineGap = { "14": "6", "16": "8", "18": "10" };
  source.lines[2].wrapGap = { "14": "4", "16": "6", "18": "8" };
  const original = structuredClone(source);
  const freeze = (value) => {
    if (value && typeof value === "object") {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  };
  freeze(source);
  assert.equal(resolveTextCompositionSize(source, "18").id, "g24/headline:28/body:18:dim2/b28,i10,w8;checkbox:18");
  assert.equal(resolveTextCompositionSize(source, "14").id, "g16/headline:20/body:14:dim2/b20,i6,w4;checkbox:14");
  assert.deepEqual(source, original);
});

test("line policies can target inherited gaps and keep the first visual row at zero", () => {
  const source = binding();
  source.lines[0] = { gapBefore: { "14": "0", "16": "0", "18": "0" } };
  source.lines[1] = { gapBefore: { "14": "14", "16": "20", "18": "24" } };
  assert.equal(resolveTextCompositionSize(source, "14").id, "g16/headline:20/b14;body:14:dim2/b20;checkbox:14");
  assert.equal(resolveTextCompositionSize(source, "16").id, baseline);
  source.lines[0].gapBefore["18"] = "2";
  assert.throws(() => resolveTextCompositionSize(source, "18"), /first visual row/);
});

test("line policies reject invalid rows, unknown fields and malformed size maps", () => {
  for (const lines of [null, {}, [null], [undefined], [{}, {}, {}, {}], [{ padding: {} }]]) {
    assert.throws(() => resolveTextCompositionSize({ ...binding(), lines }, "16"), /lines/);
  }
  for (const values of [
    { "14": "20", "16": "24" },
    { "14": "20", "16": "24", "18": "28", "20": "32" },
    { "14": "20", "16": "24", "18": "27" },
    { "14": "20", "16": "24", "18": "fluid-24-40" },
    { "14": "20", "16": "24", "18": "20" },
  ]) {
    assert.throws(() => resolveTextCompositionSize({ ...binding(), lines: [{}, {}, { gapBefore: values }] }, "16"), /lines\[2\]\.gapBefore/);
  }
});

test("line policies must match effective baseline settings, including inherited and first-row gaps", () => {
  const mismatch = { "14": "16", "16": "20", "18": "24" };
  assert.throws(() => resolveTextCompositionSize({ ...binding(), lines: [{}, {}, { gapBefore: mismatch }] }, "14"), /baseline address/);
  assert.throws(() => resolveTextCompositionSize({ ...binding(), lines: [{ gapBefore: mismatch }] }, "14"), /baseline address/);
  assert.throws(() => resolveTextCompositionSize({ ...binding(), lines: [{ inlineGap: { "14": "6", "16": "8", "18": "10" } }] }, "14"), /baseline address/);
});
