/** Reusable progress states. */
export const ASYNC_STATE_VALUES = ["default", "loading", "success"];
Object.freeze(ASYNC_STATE_VALUES);

export function normalizeAsyncState(value) {
  return ASYNC_STATE_VALUES.includes(value) ? value : "default";
}

/**
 * A request's states: the progress states, and error once it has failed. One
 * axis, so a failure cannot sit beside loading or success. A Button
 * shows progress only and never takes error; its owner passes default.
 */
export const REQUEST_STATE_VALUES = [...ASYNC_STATE_VALUES, "error"];
Object.freeze(REQUEST_STATE_VALUES);

export function normalizeRequestState(value) {
  return REQUEST_STATE_VALUES.includes(value) ? value : "default";
}
