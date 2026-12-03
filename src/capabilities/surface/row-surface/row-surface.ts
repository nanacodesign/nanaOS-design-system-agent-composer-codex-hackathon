export const ROW_SURFACE_SIZES = ["14", "16", "18"] as const;
export const ROW_SURFACE_RADII = ["0", "4", "8", "12", "16", "24", "32", "800"] as const;
export const ROW_SURFACE_DIVIDER_STYLES = ["solid", "dashed", "none"] as const;

export const ROW_SURFACE_DEFAULTS = {
  size: "16",
  radius: "16",
  dividerStyle: "solid",
} as const;

export type RowSurfaceSize = (typeof ROW_SURFACE_SIZES)[number];
export type RowSurfaceRadius = (typeof ROW_SURFACE_RADII)[number];
export type RowSurfaceDividerStyle = (typeof ROW_SURFACE_DIVIDER_STYLES)[number];
