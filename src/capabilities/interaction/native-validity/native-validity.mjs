const REASON_ORDER = [
  "badInput",
  "customError",
  "patternMismatch",
  "rangeOverflow",
  "rangeUnderflow",
  "stepMismatch",
  "tooLong",
  "tooShort",
  "typeMismatch",
  "valueMissing",
];

export function readNativeValidity(input) {
  const validity = input.validity;
  if (!input.willValidate || validity.valid) return { invalid: false, reason: null, message: "" };
  const reason = REASON_ORDER.find((key) => validity[key]) ?? null;
  return { invalid: true, reason, message: input.validationMessage || "" };
}
