// =============================================================================
// Toast store — framework-free observer state behind the imperative
// `toast` API. `n-toast` instances subscribe and render the records.
//
// Inspired by Sonner by Emil Kowalski (https://sonner.emilkowal.ski,
// MIT, Copyright (c) 2023 Emil Kowalski). Reimplemented from scratch for
// nanaOS web components; behavioral constants follow sonner v2.
// =============================================================================

export type ToastMessageTone = "note" | "success" | "warning" | "danger";

export type ToastType = "default" | "loading" | ToastMessageTone;

export type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "center"
  | "right-center"
  | "left-center";

export type ToastId = number | string;

export type ToastButtonConfig = {
  label: string;
  onClick?: (event: MouseEvent) => void;
};

export type ToastOptions = {
  id?: ToastId;
  description?: string;
  /** Auto-dismiss delay in ms. `Infinity` keeps the toast until dismissed. */
  duration?: number;
  /** Material Symbols registry name. `false` suppresses the tone icon. */
  icon?: string | false;
  action?: ToastButtonConfig;
  cancel?: ToastButtonConfig;
  closeButton?: boolean;
  /** Defaults to true. Non-dismissible toasts ignore swipe and close. */
  dismissible?: boolean;
  /** Tinted status-container surface for toned toasts. */
  richColors?: boolean;
  /** Per-toast position override. */
  position?: ToastPosition;
  /** Route this toast to the `n-toast` whose `name` matches. */
  target?: string;
  /** Fires on user or programmatic dismissal (never on auto-close). */
  onDismiss?: (toast: ToastRecord) => void;
  /** Fires only when the auto-dismiss timer elapses. */
  onAutoClose?: (toast: ToastRecord) => void;
};

export type ToastRecord = ToastOptions & {
  id: ToastId;
  title: string;
  type: ToastType;
  /** Unstyled custom content rendered instead of the toast anatomy. */
  customContent?: HTMLElement;
  /** Set once the toast belonged to a promise lifecycle. */
  promise?: boolean;
  delete?: boolean;
};

export type ToastPromiseResult<Value> =
  | string
  | (ToastOptions & { message: string })
  | ((value: Value) => string | (ToastOptions & { message: string }) | Promise<string | (ToastOptions & { message: string })>);

export type ToastPromiseOptions<Value> = ToastOptions & {
  loading?: string;
  success?: ToastPromiseResult<Value>;
  error?: ToastPromiseResult<unknown>;
  description?: string;
  finally?: () => void | Promise<void>;
};

type ToastEvent = ToastRecord | { id: ToastId; dismiss: true };

type ToastSubscriber = (event: ToastEvent) => void;

let toastIdCounter = 0;

const hasCustomId = (id: ToastId | undefined): id is ToastId =>
  typeof id === "number" || (typeof id === "string" && id.length > 0);

class ToastObserver {
  private subscribers: ToastSubscriber[] = [];
  /** Full creation history, including dismissed toasts. */
  toasts: ToastRecord[] = [];
  private dismissedToasts = new Set<ToastId>();

  subscribe(subscriber: ToastSubscriber): () => void {
    this.subscribers.push(subscriber);
    return () => {
      const index = this.subscribers.indexOf(subscriber);
      if (index !== -1) this.subscribers.splice(index, 1);
    };
  }

  private publish(event: ToastEvent): void {
    for (const subscriber of [...this.subscribers]) subscriber(event);
  }

  create(
    options: ToastOptions & {
      title?: string;
      type?: ToastType;
      customContent?: HTMLElement;
      promise?: boolean;
    },
  ): ToastId {
    const id = hasCustomId(options.id) ? options.id : ++toastIdCounter;
    const existing = this.toasts.find((toast) => toast.id === id);
    this.dismissedToasts.delete(id);
    if (existing) {
      const merged: ToastRecord = { ...existing, ...options, id, title: options.title ?? existing.title };
      this.toasts = this.toasts.map((toast) => (toast.id === id ? merged : toast));
      this.publish(merged);
      return id;
    }
    const record: ToastRecord = {
      type: "default",
      title: "",
      ...options,
      id,
    };
    this.toasts = [record, ...this.toasts];
    this.publish(record);
    return id;
  }

  dismiss(id?: ToastId): ToastId | undefined {
    if (id === undefined) {
      for (const toast of this.toasts) {
        if (this.dismissedToasts.has(toast.id)) continue;
        this.dismissedToasts.add(toast.id);
        this.publish({ id: toast.id, dismiss: true });
      }
      return undefined;
    }
    this.dismissedToasts.add(id);
    this.publish({ id, dismiss: true });
    return id;
  }

  /**
   * Records a stack-local removal (auto-close, swipe, close button) so
   * getToasts() stays accurate and late-mounting stacks do not resurrect
   * the toast. Publishes nothing — the removing stack already updated.
   */
  markDismissed(id: ToastId): void {
    this.dismissedToasts.add(id);
  }

  isDismissed(id: ToastId): boolean {
    return this.dismissedToasts.has(id);
  }

  getActiveToasts(): ToastRecord[] {
    return this.toasts.filter((toast) => !this.dismissedToasts.has(toast.id));
  }

  getHistory(): ToastRecord[] {
    return [...this.toasts];
  }
}

export const toastState = new ToastObserver();

const createToneToast =
  (type: ToastType) =>
  (message: string, options: ToastOptions = {}): ToastId =>
    toastState.create({ ...options, title: message, type });

const isHttpResponseLike = (value: unknown): value is { ok: boolean; status: number } =>
  typeof value === "object" &&
  value !== null &&
  "ok" in value &&
  typeof (value as { ok: unknown }).ok === "boolean" &&
  "status" in value &&
  typeof (value as { status: unknown }).status === "number";

async function resolvePromiseResult<Value>(
  result: ToastPromiseResult<Value>,
  value: Value,
): Promise<ToastOptions & { message: string }> {
  const resolved = typeof result === "function" ? await result(value) : result;
  return typeof resolved === "string" ? { message: resolved } : resolved;
}

function promiseToast<Value>(
  promise: Promise<Value> | (() => Promise<Value>),
  options?: ToastPromiseOptions<Value>,
): (ToastId & { unwrap: () => Promise<Value> }) | { unwrap: () => Promise<Value> } | undefined {
  if (!options) return undefined;

  let id: ToastId | undefined;
  if (options.loading !== undefined) {
    id = toastState.create({
      ...options,
      title: options.loading,
      type: "loading",
      promise: true,
      description: options.description,
    });
  }

  const pending = typeof promise === "function" ? promise() : promise;
  let shouldDismiss = id !== undefined;

  const settled = pending
    .then(async (value) => {
      // Resolved Error instances and HTTP-like { ok: false } responses route
      // to the error handler, matching sonner's promise semantics.
      const failedResponse = isHttpResponseLike(value) && !value.ok;
      if (value instanceof Error || failedResponse) {
        if (options.error !== undefined) {
          shouldDismiss = false;
          const reason: unknown = failedResponse
            ? `HTTP error! status: ${(value as { status: number }).status}`
            : value;
          const resolved = await resolvePromiseResult(options.error, reason);
          id = toastState.create({ ...options, ...resolved, id, title: resolved.message, type: "danger", promise: true });
        }
        return value;
      }
      if (options.success !== undefined) {
        shouldDismiss = false;
        const resolved = await resolvePromiseResult(options.success, value);
        id = toastState.create({ ...options, ...resolved, id, title: resolved.message, type: "success", promise: true });
      }
      return value;
    })
    .catch(async (error: unknown) => {
      if (options.error !== undefined) {
        shouldDismiss = false;
        const resolved = await resolvePromiseResult(options.error, error);
        id = toastState.create({ ...options, ...resolved, id, title: resolved.message, type: "danger", promise: true });
      }
      throw error;
    })
    .finally(() => {
      if (shouldDismiss && id !== undefined) toastState.dismiss(id);
      void options.finally?.();
    });

  const unwrap = (): Promise<Value> => settled as Promise<Value>;
  if (id === undefined) return { unwrap };
  // Box the primitive id so callers get both the toast id and unwrap(),
  // mirroring sonner's Object.assign(id, { unwrap }) return shape.
  return Object.assign(Object(id) as object, { unwrap }) as ToastId & { unwrap: () => Promise<Value> };
}

type ToastFunction = (message: string, options?: ToastOptions) => ToastId;

export type ToastApi = ToastFunction & {
  message: ToastFunction;
  note: ToastFunction;
  success: ToastFunction;
  warning: ToastFunction;
  danger: ToastFunction;
  loading: ToastFunction;
  custom: (render: (id: ToastId) => HTMLElement, options?: ToastOptions) => ToastId;
  promise: typeof promiseToast;
  dismiss: (id?: ToastId) => ToastId | undefined;
  getToasts: () => ToastRecord[];
  getHistory: () => ToastRecord[];
};

export const toast: ToastApi = Object.assign(
  ((message: string, options: ToastOptions = {}) =>
    toastState.create({ ...options, title: message, type: "default" })) as ToastFunction,
  {
    message: createToneToast("default"),
    note: createToneToast("note"),
    success: createToneToast("success"),
    warning: createToneToast("warning"),
    danger: createToneToast("danger"),
    loading: createToneToast("loading"),
    custom: (render: (id: ToastId) => HTMLElement, options: ToastOptions = {}): ToastId => {
      const id = hasCustomId(options.id) ? options.id : ++toastIdCounter;
      return toastState.create({ ...options, id, title: "", type: "default", customContent: render(id) });
    },
    promise: promiseToast,
    dismiss: (id?: ToastId) => toastState.dismiss(id),
    getToasts: () => toastState.getActiveToasts(),
    getHistory: () => toastState.getHistory(),
  },
);
