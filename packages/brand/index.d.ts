import type { BrandColorTarget, BrandColorRecommendation } from './recommendations.js';

export type ThemeMode = "light" | "dark";
/** Display gamuts the engine paints and measures; sRGB is every Brand's base. */
export type Gamut = "srgb" | "p3";
export type BrandRoleId =
  | "primary"
  | "primary-hover"
  | "primary-pressed"
  | "ink"
  | "tone-dim1"
  | "tone-dim2"
  | "tone-dim4"
  | "hover-background"
  | "active-background"
  | "selected-background";

export type Rgb = { r: number; g: number; b: number };
export type Rgba = Rgb & { alpha: number };
/** Canonical colors use integer L percent, four-decimal C, and integer H degrees. */
export type OklchColor = { L: number; C: number; H: number; alpha?: number; css?: string; sourceInput?: string };
/** Metadata retained when an authored colour is parsed into canonical OKLCH. */
export type ParsedColor = OklchColor & {
  css: string;
  sourceInput: string;
  sourceFormat: "hex" | "rgb" | "hsl" | "oklch";
  sourceGamut: "srgb" | "out-of-srgb";
};
export type ThemedColor = { light: OklchColor; dark: OklchColor };
export type SystemPrimitiveRefs = Readonly<Record<string, { light: string; dark: string }>>;
export type BrandCustomizationTarget = { role: BrandRoleId; theme: ThemeMode };
export type BrandCustomization = { id: string; targets: BrandCustomizationTarget[]; color: string };

export type BrandConfig = {
  schemaVersion?: 1;
  seed: string;
  /** Themes supported by the product and included in diagnostics; both are derived internally. */
  themes?: ThemeMode[];
  /** The theme whose resting primary paints the Seed as entered; the other theme's rest is fitted to its pairs. Default: light, or the only supported theme. Must be a supported theme. */
  seedTheme?: ThemeMode;
  name?: string;
  /** Final Primitive suffix, local to the download. Use distinct codes when combining brands. Defaults to the first two ASCII letters of name, or "brand". */
  brandCode?: string;
  exportPolicy?: "acknowledge" | "strict" | null;
  /** Diagnostic gate, default "apca"; the other standard is reference. Generated colors always use APCA, so switching the gate preserves colors and customizations. */
  contrastStandard?: "apca" | "wcag";
  /**
   * Display gamuts the Brand ships; must include "srgb". By default (["srgb", "p3"]) every generated Primitive also gets a
   * Display P3 value at the same L and H, every pair is measured again on those values, and the export restates the differing
   * Primitives under `@media (color-gamut: p3)`. ["srgb"] opts out; sRGB output is byte identical either way.
   */
  gamuts?: Gamut[];
  customizations?: BrandCustomization[];
};

export type BrandPrimitive = {
  name: string;
  /** The sRGB value, which every screen can paint. */
  color: OklchColor;
  cssValue: string | null;
  /** The Display P3 value at the same L and H; equal to color when P3 adds no chroma, null for a reused System Primitive or a Brand that opted out of p3. */
  colorP3: OklchColor | null;
  cssValueP3: string | null;
  usedBy: string[];
  targets: BrandCustomizationTarget[];
  customizationIds: string[];
  customized: boolean;
  status: "generated" | "customized" | "system";
  source: "brand" | "system";
};

export type BrandPalette = {
  primitives: BrandPrimitive[];
  references: Record<BrandRoleId, Record<ThemeMode, string>>;
  referenceSources: Record<BrandRoleId, Record<ThemeMode, "brand" | "system">>;
  nameOf(color: OklchColor): string;
};

export type BrandContrastStandard = "apca" | "wcag";
export declare const CONTRAST_STANDARDS: readonly BrandContrastStandard[];
export declare const GAMUTS: readonly Gamut[];
export type GamutStatus = "srgb" | "out-of-srgb" | "p3" | "out-of-p3";

export type BrandContrastCheck = {
  id: string;
  severity: "info" | "warning" | "advisory";
  required?: boolean;
  category?: string;
  note?: string;
  cause?: "pass" | "system-baseline-failure" | "brand-context-regression";
  /** True when the pair meets its APCA tier; WCAG 2.2 is reference only. */
  passed: boolean;
  role: BrandRoleId | string;
  consumer: string;
  theme: ThemeMode;
  state: string;
  /** The gamut this pair was painted and measured in; a Display P3 check carries the same id with a /p3 suffix. */
  gamut?: Gamut;
  affectedTargets: Array<BrandCustomizationTarget & { customizationId: string; generatedValue?: string }>;
  customizationIds: string[];
  foreground: { role: string; token: string; value: string; gamut?: GamutStatus; effectiveSrgb?: Rgba; effectiveP3?: Rgba };
  background: {
    role: string;
    token: string;
    value: string;
    gamut?: GamutStatus;
    composited?: boolean;
    base?: { role: string; token: string; value: string };
    effectiveValue?: string;
    effectiveSrgb?: Rgba;
    effectiveP3?: Rgba;
  };
  actual: { wcag: number | null; apca: number | null; [key: string]: unknown };
  wcag: number | null;
  apca: number | null;
  criteria: { wcag?: number; apca?: number; wcagCriterion?: string; apcaPolicy?: string; distinctColors?: boolean };
  /** The Brand's chosen contrast standard decides `passed`; the other is reference. */
  gate?: BrandContrastStandard;
  reference?: {
    wcag?: { criterion: string; minimum: number; actual: number | null; met: boolean };
    apca?: { minimum: number; actual: number | null; met: boolean };
  };
  baseline?: { wcag: number; apca: number; passed: boolean; foregroundGamut?: string; backgroundGamut?: string };
  message: string;
};

export type BrandDiagnostic = { code: string; message: string; checkId?: string; customizationId?: string };
export type BrandReport = {
  revision?: string;
  errors: BrandDiagnostic[];
  warnings: BrandDiagnostic[];
  advisories: BrandDiagnostic[];
  baselineIssues: BrandDiagnostic[];
  checks: BrandContrastCheck[];
  scope: {
    themes: ThemeMode[];
    gamuts: Gamut[];
    seedTheme?: ThemeMode;
    thumb?: Record<ThemeMode, "background-thumb" | "foreground-inverse">;
    roles: BrandRoleId[];
    systemSurfaces: string[];
    brandTones: BrandRoleId[];
    brandFeedback: BrandRoleId[];
    combinations: string;
    systemInvariance: string;
    limitations: string[];
    primitiveCount: number;
    generatedPrimitiveCount: number;
    reusedSystemPrimitiveCount: number;
    uncheckedProtectedPairs: Array<{ role: string; consumer: string; theme: ThemeMode; reason: string }>;
    protectedPairStatus: "checked" | "partial";
  };
  exportPolicy: BrandConfig["exportPolicy"];
  contrastStandard: "apca" | "wcag";
  exportStatus: "policy-unset" | "ready" | "acknowledgement-required" | "strict-blocked";
};

export type RoleRecipeEntry = OklchColor & {
  lightness?: string;
  chroma?: string;
  targetL?: number;
  systemTargetL?: number;
  seedTheme?: ThemeMode;
  alphaOf?: string;
  group?: string;
  shift?: number;
  contrast?: string;
  onRole?: string;
  adjusted?: boolean;
  passed?: boolean;
};
export type RoleRecipeStep = {
  lightness?: { seed?: boolean; system?: string; relativeTo?: string; atLeast?: number };
  chroma?: "seed" | "solid" | "relative-saturation";
  contrast?: string;
  alphaOf?: [string, ThemeMode];
  alpha?: number;
};
export type RoleRecipe = {
  purpose: string;
  consumers: string[];
  group?: string;
  light: RoleRecipeStep & Record<string, unknown>;
  dark: RoleRecipeStep & Record<string, unknown>;
};

export type BrandTheme = {
  revision: string;
  seed: OklchColor & {
    input: string;
    authoredSeed: { input: string; coordinates: OklchColor };
    requested: OklchColor;
    /** The Seed with its chroma fitted into sRGB at the same L and H; `adjusted` says whether it differs from the Seed. Reported only, never used to paint or serialize the Brand family. */
    fitted: OklchColor;
    adjusted: boolean;
    cusp: number;
    /** The largest Display P3 chroma at the Seed's L and H. */
    cuspP3: number;
    displayPolicy: string;
  };
  authoredSeed: { input: string; coordinates: OklchColor };
  displayIdentity: OklchColor;
  identityPolicy: { authoredInputPreserved: true; display: string };
  H: number;
  exportPolicy: BrandConfig["exportPolicy"];
  gamuts: Gamut[];
  semantic: Record<BrandRoleId, ThemedColor>;
  /** Display P3 twins of `semantic` (same L, H and alpha, the chroma P3 allows); null when the Brand opted out of p3. */
  semanticP3: Record<BrandRoleId, ThemedColor> | null;
  /** The System role the checked Switch thumb paints over this Brand's tracks, per theme: white while it reads on every track state under the Brand's standard, else the theme's inverse foreground (bound as --brand-color-thumb in the Brand scope). */
  thumb: Record<ThemeMode, "background-thumb" | "foreground-inverse">;
  generatedSemantic: Record<BrandRoleId, ThemedColor>;
  semanticRefs: BrandPalette["references"];
  palette: BrandPalette;
  recipes: Record<BrandRoleId, Record<ThemeMode, RoleRecipeEntry>>;
  contrast: BrandContrastCheck[];
  warnings: string[];
  report: BrandReport;
  config: BrandConfig;
};

export declare class BrandInputError extends Error {
  code: string;
  path: string;
}

export declare const BRAND_ROLE_IDS: readonly BrandRoleId[];
export declare const ROLE_RECIPES: Readonly<Record<BrandRoleId, unknown>>;
export declare const SYSTEM_ROLES: Readonly<Record<string, ThemedColor>>;
export declare const SYSTEM_PRIMITIVE_REFS: SystemPrimitiveRefs;
export declare const SYSTEM_PRIMITIVE_COLORS: Readonly<Record<string, OklchColor>>;
export declare const BRAND_SCOPE_ATTRIBUTE: "data-brand-color";
export declare const TEXT_MIN: Readonly<{ wcag: number; apca: number }>;
export declare const LARGE_MIN: Readonly<{ wcag: number; apca: number }>;
/** Opaque Brand tone at a System surface lightness, for product-owned canvases; full gamut strength in Light, 60% in Dark, painted in sRGB or Display P3. */
export declare function deriveBrandSurface(seed: OklchColor | string, systemSurface: OklchColor, options?: { theme?: ThemeMode; strength?: number; gamut?: Gamut }): OklchColor;
/** Opaque generated tone retaining Seed hue and relative gamut saturation, painted in sRGB or Display P3. */
export declare function deriveBrandTone(seed: OklchColor | string, lightness: number, gamut?: Gamut): OklchColor;
export declare function brandColorFamily(color: Pick<OklchColor, 'C' | 'H'>): string;

export declare function deriveBrandTheme(config: BrandConfig, options?: {
  system?: Record<string, ThemedColor>;
  systemPrimitiveRefs?: SystemPrimitiveRefs;
  systemPrimitiveColors?: Record<string, OklchColor>;
}): BrandTheme;
export declare function validateBrandTheme(theme: BrandTheme): BrandReport;
export declare function buildBrandPalette(theme: BrandTheme): BrandPalette;
/** A supplied palette must equal the calculated palette; formatters must return exact canonical OKLCH literals. */
export declare function brandThemeBlocks(theme: BrandTheme, paletteOrFormatter?: BrandPalette | ((color: OklchColor) => string)): {
  primitives: string[];
  /** The Primitives whose Display P3 value differs, for the `@media (color-gamut: p3)` block; empty when the Brand opted out of p3. */
  primitivesP3: string[];
  root: string[];
  brand: string[];
  system: string[];
};
export declare function renderBrandThemeCss(theme: BrandTheme, options?: { scope?: string; layer?: string | null }): string;
export declare function describeRoleRecipe(entry: RoleRecipeEntry | undefined): string;

/** HEX, absolute numeric RGB/RGBA or HSL/HSLA (space or comma syntax), or OKLCH. */
export declare function parseColor(input: string): ParsedColor;
/** L/H round to integers; C truncates after four decimals and alpha truncates to a whole percent. */
export declare function canonicalColor(color: OklchColor): OklchColor;
/** True at L 0 or 100, where OKLCH holds no in-gamut chroma (black and white). */
export declare function isLightnessEndpoint(L: number): boolean;
/** canonicalColor, plus C 0 (and H 0) at a lightness endpoint so Brand black/white match System black/white. */
export declare function canonicalBrandColor(color: OklchColor): OklchColor;
/** Largest four-decimal chroma that L displays in a gamut (sRGB by default), capped at C. */
export declare function displayableChroma(L: number, C: number, H: number, gamut?: Gamut): number;
/** Preserve normalized L/C/alpha, using the anchor hue and its C only when omitted. */
export declare function canonicalFamilyColor(color: Pick<OklchColor, "L" | "alpha"> & Partial<Pick<OklchColor, "C" | "H">>, anchor: OklchColor): OklchColor;
/** Compact collision suffix encoding canonical C times 10000, padded to four digits; c0177 means C 0.0177. */
export declare function brandChromaPart(C: number): string;
/** A Brand code: a lowercase letter, then lowercase letters and digits, never an alpha segment such as a50. */
export declare const BRAND_CODE_PATTERN: RegExp;
/** The first two letters of a Brand name, accents removed and lowercased; "brand" when the name has none. */
export declare function suggestedBrandCode(name: string): string;

export type SeedFormat = "HEX" | "RGB" | "HSL" | "OKLCH";
export type SeedChannel = {
  readonly label: string;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly unit: string;
  readonly inputMode: "text" | "decimal";
};
/** The Seed editor's formats and the channels each one edits. */
export declare const COLOR_FORMATS: Readonly<Record<SeedFormat, {
  readonly label: string;
  readonly channels: readonly SeedChannel[];
}>>;
/** A Seed as one format's channels, for display: HEX, RGB, HSL and the picker use clipped sRGB; alpha is a percentage. */
export declare function colorChannels(seed: string, format: SeedFormat): {
  channels: string[];
  alpha: string;
  picker: string;
};
/**
 * The canonical OKLCH Seed for edited channels. Throws with a reader-facing
 * message for an incomplete or out-of-range channel. An explicit opacity
 * percentage overrides an embedded HEX alpha; with sourceSeed, channels equal
 * to its display conversion return sourceSeed unchanged.
 */
export declare function seedFromChannels(format: SeedFormat, channels: ReadonlyArray<string | number>, alphaPercent?: string | number, sourceSeed?: string): string;
export declare function formatOklch(color: OklchColor): string;
export declare function oklchToSrgb(L: number, C: number, H: number): Rgb;
export declare function srgbToOklch(rgb: Rgb): OklchColor;
/** Encoded Display P3 channels, clipped to P3; P3 shares the sRGB transfer curve. */
export declare function oklchToP3(L: number, C: number, H: number): Rgb;
export declare function p3ToOklch(rgb: Rgb): OklchColor;
export declare function srgbToHex(rgb: Rgb, alpha?: number): string;
export declare function inGamut(L: number, C: number, H: number, eps?: number, gamut?: Gamut): boolean;
export declare function maxChromaInGamut(L: number, H: number, iterations?: number, gamut?: Gamut): number;
/** APCA Lc of channels encoded in one gamut, with that gamut's weights (Display P3: APCA W3 0.1.9). */
export declare function apcaLc(text: Rgb, background: Rgb, gamut?: Gamut): number;
export declare function wcagRatio(a: Rgb, b: Rgb, gamut?: Gamut): number;
export declare function composite(foreground: Rgb, alpha: number, background: Rgb): Rgb;
export declare function compositeRGBA(foreground: Rgba, background: Rgba): Rgba;
export type { BrandColorTarget, BrandColorRecommendation } from './recommendations.js';
export type { BrandSeed, BrandSeedChecks } from './seeds.js';
export { BRAND_SEEDS, brandSeed } from './seeds.js';
export declare function recommendBrandColor(
  theme: BrandTheme,
  targets: BrandColorTarget[],
  options?: { signal?: AbortSignal },
): Promise<BrandColorRecommendation | null>;
