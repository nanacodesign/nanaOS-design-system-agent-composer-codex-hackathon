export const DEFAULT_TEL_PATTERN: string;
export function isAllowedTelephoneValue(value: string): boolean;
export function isAllowedTelephoneEdit(value: string, selectionStart: number, selectionEnd: number, insertedText: string): boolean;
export function resolveInputPattern(type: string, pattern?: string): string | undefined;
export function getInputValidationMessage(
  validation: { invalid: boolean; reason: string | null; message: string },
  type: string,
  pattern?: string,
  language?: string,
  input?: Pick<HTMLInputElement, "minLength" | "maxLength" | "min" | "max" | "step"> | null,
): { text: string; lang: string };
export function telephoneInputNotice(language?: string): { text: string; lang: string };
