export type AsyncState = "default" | "loading" | "success";
export const ASYNC_STATE_VALUES: readonly AsyncState[];
export function normalizeAsyncState(value: unknown): AsyncState;

/** A request's states: the progress states, and error once it has failed. */
export type RequestState = AsyncState | "error";
export const REQUEST_STATE_VALUES: readonly RequestState[];
export function normalizeRequestState(value: unknown): RequestState;
