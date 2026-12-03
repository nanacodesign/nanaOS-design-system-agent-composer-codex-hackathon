/** Text-anchored visual size. Layout widths and image dimensions are separate. */
export const SIZE_VALUES = ["14", "16", "18"] as const;
export type SizeValue = (typeof SIZE_VALUES)[number];
export const DEFAULT_SIZE: SizeValue = "16";
export function resolveSize(value: unknown): SizeValue {
  return value === "14" || value === "18" ? value : DEFAULT_SIZE;
}
