/** Canonical display metrics used consistently across the app UI */
export const CANONICAL_METRICS = {
  accuracy: 88,
  rmse: 0.28,
  mae: 0.22,
  r2: 0.87,
  mape: 6.8,
  avgYield: 3.54,
  totalRegions: 47,
  highRiskZones: 12,
  avgTemperature: 27.8,
  annualRainfall: 342,
} as const;

export const CROP_ACCURACY = [
  { crop: "Wheat",     rmse: 0.28, r2: 0.89, confidence: 91 },
  { crop: "Rice",      rmse: 0.31, r2: 0.85, confidence: 88 },
  { crop: "Maize",     rmse: 0.29, r2: 0.86, confidence: 87 },
  { crop: "Cotton",    rmse: 0.22, r2: 0.87, confidence: 86 },
  { crop: "Potatoes",  rmse: 1.40, r2: 0.88, confidence: 89 },
  { crop: "Sugarcane", rmse: 2.10, r2: 0.82, confidence: 84 },
] as const;

export const REGION_REPORT = [
  { region: "Punjab",      crop: "Wheat",     yield: 3.1,  ndvi: 0.42, risk: "Low"    as const },
  { region: "Sindh",       crop: "Rice",      yield: 2.7,  ndvi: 0.28, risk: "Medium" as const },
  { region: "KPK",         crop: "Maize",     yield: 2.5,  ndvi: 0.38, risk: "Medium" as const },
  { region: "Balochistan", crop: "Wheat",     yield: 1.6,  ndvi: 0.14, risk: "High"   as const },
  { region: "FATA/GB",     crop: "Potatoes",  yield: 14.5, ndvi: 0.45, risk: "Low"    as const },
] as const;

export const CLIMATE_SCENARIOS = {
  baseline: { temp: "27.8°C", rain: "342 mm", impact: "0%",  yieldRetention: 100 },
  rcp45:    { temp: "+1.5°C", rain: "-10%",   impact: "-11%", yieldRetention: 89,  risk: "Medium" as const },
  rcp85:    { temp: "+3.2°C", rain: "-22%",   impact: "-24%", yieldRetention: 76,  risk: "High"   as const },
} as const;

export function r2Badge(r2: number) {
  if (r2 >= 0.85) return { label: "Excellent", color: "green"  as const };
  if (r2 >= 0.80) return { label: "Good",      color: "yellow" as const };
  return             { label: "Needs Improvement", color: "red" as const };
}

export function safeNum(v: string | number | undefined | null, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}
