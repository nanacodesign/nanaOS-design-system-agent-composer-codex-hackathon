import type { BrandTheme } from './index.js';

export type BrandColorTarget = {
  role: keyof BrandTheme['semantic'];
  theme: 'light' | 'dark';
};

export type BrandColorRecommendation = {
  color: string;
  targets: BrandColorTarget[];
  basedOnRevision: string;
  checkedCombinations: number;
  explanation: string;
};

export declare function recommendBrandColor(
  theme: BrandTheme,
  targets: BrandColorTarget[],
  options?: { signal?: AbortSignal },
): Promise<BrandColorRecommendation | null>;
