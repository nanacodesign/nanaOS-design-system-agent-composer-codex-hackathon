export type ValidationMessageKey =
  | "select-required"
  | "input-required" | "input-email" | "input-url" | "input-number" | "input-pattern" | "input-too-short" | "input-too-long"
  | "input-min" | "input-max" | "input-step" | "input-tel" | "input-tel-notice"
  | "date-required" | "date-invalid" | "date-from" | "date-through" | "date-between"
  | "time-required" | "time-invalid" | "time-from" | "time-through" | "time-between" | "time-step";
export function validationLanguage(context?: Element | null, locale?: string): string;
export function validationMessage(key: ValidationMessageKey, language?: string, values?: Record<string, string | number | undefined>): { text: string; lang: string };
