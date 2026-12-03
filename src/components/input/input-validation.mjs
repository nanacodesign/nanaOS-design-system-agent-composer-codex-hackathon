import { validationMessage } from "../../capabilities/interaction/validation-messages.mjs";

export const DEFAULT_TEL_PATTERN = String.raw`\s*(?:\+?[0-9]|\([0-9])(?:[0-9]|\s|\(|\)|\.|-)*\s*`;

const DEFAULT_TEL_CHARACTERS = /^[0-9\s().+-]*$/;

export function isAllowedTelephoneValue(value) {
  if (!DEFAULT_TEL_CHARACTERS.test(value)) return false;
  const plusIndex = value.indexOf("+");
  return plusIndex < 0 || (
    value.lastIndexOf("+") === plusIndex
    && value.slice(0, plusIndex).trim() === ""
  );
}

export function isAllowedTelephoneEdit(value, selectionStart, selectionEnd, insertedText) {
  const start = Math.max(0, Math.min(value.length, selectionStart));
  const end = Math.max(start, Math.min(value.length, selectionEnd));
  const nextValue = `${value.slice(0, start)}${insertedText}${value.slice(end)}`;
  return isAllowedTelephoneValue(nextValue);
}

export function resolveInputPattern(type, pattern) {
  if (typeof pattern === "string" && pattern.length > 0) return pattern;
  return type === "tel" ? DEFAULT_TEL_PATTERN : undefined;
}

/**
 * The words for a failed native constraint, in `language`, with the language
 * they are written in (validation-messages.mjs). The browser's own message
 * follows the browser's language, so it is never printed. A message the
 * product set with setCustomValidity is the product's own words: it comes
 * back as it is, with no language.
 */
export function getInputValidationMessage(validation, type, pattern, language, input) {
  if (!validation.invalid) return { text: "", lang: "" };
  switch (validation.reason) {
    case "valueMissing": return validationMessage("input-required", language);
    case "typeMismatch": return validationMessage(type === "url" ? "input-url" : "input-email", language);
    case "badInput": return validationMessage(type === "number" ? "input-number" : "input-pattern", language);
    case "patternMismatch": return validationMessage(type === "tel" && !pattern ? "input-tel" : "input-pattern", language);
    case "tooShort": return validationMessage("input-too-short", language, { min: input?.minLength });
    case "tooLong": return validationMessage("input-too-long", language, { max: input?.maxLength });
    case "rangeUnderflow": return validationMessage("input-min", language, { min: input?.min });
    case "rangeOverflow": return validationMessage("input-max", language, { max: input?.max });
    case "stepMismatch": return validationMessage("input-step", language, { step: input?.step });
    default: return { text: validation.message, lang: "" };
  }
}

/** The notice a telephone field shows when a character is refused, in `language`. */
export function telephoneInputNotice(language) {
  return validationMessage("input-tel-notice", language);
}
