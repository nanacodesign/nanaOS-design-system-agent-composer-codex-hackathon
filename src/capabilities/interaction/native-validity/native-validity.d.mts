export type NativeValidityReason =
  | "badInput"
  | "customError"
  | "patternMismatch"
  | "rangeOverflow"
  | "rangeUnderflow"
  | "stepMismatch"
  | "tooLong"
  | "tooShort"
  | "typeMismatch"
  | "valueMissing";

export interface NativeValidityResult {
  invalid: boolean;
  reason: NativeValidityReason | null;
  message: string;
}

export function readNativeValidity(
  input: Pick<HTMLInputElement, "willValidate" | "validity" | "validationMessage">,
): NativeValidityResult;
