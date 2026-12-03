import assert from "node:assert/strict";
import { test } from "node:test";
import { ASYNC_STATE_VALUES, normalizeAsyncState } from "../src/capabilities/async-state.mjs";

test("async states share canonical values and anything else reads default", () => {
  assert.deepEqual(ASYNC_STATE_VALUES, ["default", "loading", "success"]);
  for (const value of ASYNC_STATE_VALUES) assert.equal(normalizeAsyncState(value), value);
  for (const value of [undefined, null, "succeeded", "saving", "toString", 0]) assert.equal(normalizeAsyncState(value), "default");
  assert.ok(Object.isFrozen(ASYNC_STATE_VALUES));
});

test("request states are the async states plus error, on one axis", async () => {
  const { REQUEST_STATE_VALUES, normalizeRequestState } = await import("../src/capabilities/async-state.mjs");
  assert.deepEqual(REQUEST_STATE_VALUES, ["default", "loading", "success", "error"]);
  for (const value of REQUEST_STATE_VALUES) assert.equal(normalizeRequestState(value), value);
  for (const value of [undefined, null, "ready", "failed", "toString", 0]) assert.equal(normalizeRequestState(value), "default");
  assert.ok(Object.isFrozen(REQUEST_STATE_VALUES));
});
