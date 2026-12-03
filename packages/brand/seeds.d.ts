export type BrandSeedChecks = {
  /** The gate that decided: APCA, the engine's default. */
  standard: "apca";
  /** The export policy the report ran under. strict blocks on any warning. */
  policy: "strict";
  themes: ReadonlyArray<"light" | "dark">;
  gamuts: ReadonlyArray<"srgb" | "p3">;
  exportStatus: "ready";
  errors: 0;
  warnings: 0;
  /** Every pair the report measured, across themes and gamuts. */
  pairs: number;
  /** Pairs the engine marks required. */
  requiredPairs: number;
  requiredPairsPassed: number;
  /** Required pairs the System fails by itself; the Brand did not cause them. */
  systemBaselineFailures: number;
  /** Advisory findings: opt-in Brand tones and Status pairs a product may never paint. */
  advisories: number;
};

export type BrandSeed = {
  /** Stable id of the hue: "blue", "pink". */
  id: string;
  /** English name; translate it in the product. */
  label: string;
  /** The Seed, canonical OKLCH: pass it as BrandConfig.seed. */
  seed: string;
  /** The Seed clipped to sRGB, for a swatch or a native picker. */
  hex: string;
  /** What deriveBrandTheme reported for this seed (strict, APCA, both themes, both gamuts). */
  checks: BrandSeedChecks;
  /** The same seed with WCAG 2.2 as the gate: reference only. */
  wcag: { exportStatus: "ready" | "strict-blocked" | "acknowledgement-required" | "policy-unset"; warnings: number };
};

/** Seeds that pass the Brand Machine's strict APCA report in Light and Dark, sRGB and Display P3. */
export declare const BRAND_SEEDS: ReadonlyArray<BrandSeed>;
/** The listed seed with this id, or undefined. */
export declare function brandSeed(id: string): BrandSeed | undefined;
