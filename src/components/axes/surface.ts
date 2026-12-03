export const SURFACE_VALUES = ["base", "plain", "transparent", "filled", "filled-hairline", "outlined", "tonal", "elevated", "inverse", "link"] as const;

export type SurfaceValue = (typeof SURFACE_VALUES)[number];

const SURFACE_VALUE_SET = new Set<string>(SURFACE_VALUES);

export function defineSurfaceValues<const T extends readonly SurfaceValue[]>(values: T): T {
  return values;
}

export function isSurfaceValue(value: string): value is SurfaceValue {
  return SURFACE_VALUE_SET.has(value);
}
