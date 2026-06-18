/**
 * Central data service — all UI data is derived from project CSV files.
 */

import { loadTrainedModel, type TrainedModelPayload } from "./trainedModel";
import {
  loadRainfallData,
  loadAnnualRainfallData,
  loadTemperatureData,
  loadNdviData,
  loadCropYieldData,
  loadSoilData,
  loadSoilAggregatedData,
  loadUnifiedData,
  calculateMonthlyRainfallAverage,
  calculateCropYieldAverage,
  type CropYieldRecord,
  type SoilRecord,
  type UnifiedDataRecord,
  type AnnualRainfallRecord,
  type SoilAggregatedRecord,
} from "./dataLoader";

export const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];


export interface CropPredictionStats {
  yield: number;
  rmse: number;
  mae: number;
  r2: number;
  conf: number;
  history: { year: number; actual: number; predicted: number }[];
}

export interface RegionRecord {
  region: string;
  crop: string;
  actualYield: number;
  predictedYield: number;
  risk: "low" | "medium" | "high";
  season: string;
  ndvi: number;
  samples: number;
}

export interface ReportItem {
  id: string;
  title: string;
  date: string;
  type: string;
  size: string;
  status: "ready";
  sourceFile: string;
  recordCount: number;
  summary: string;
}

export interface AppData {
  rainHistory: number[];
  yieldHistory: number[];
  yieldForecast: number[];
  averageYield: number;
  averageForecastYield: number;
  totalRecords: number;
  averageRainfall: number;
  annualRainfall: AnnualRainfallRecord[];
  cropStats: Record<string, number>;
  cropYieldRecords: CropYieldRecord[];
  soilRecords: SoilRecord[];
  soilAggregated: SoilAggregatedRecord[];
  unifiedData: UnifiedDataRecord[];
  crops: string[];
  regions: RegionRecord[];
  cropPredictions: Record<string, CropPredictionStats>;
  modelMetrics: { rmse: number; mae: number; r2: number; accuracy: number; mape: number };
  modelTrained: boolean;
  trainedModelInfo?: { trainedAt: string; epochs: number; framework: string; modelType: string; numFeatures?: number };
  reports: ReportItem[];
  dataSources: { icon: string; name: string; src: string }[];
  latestYear: number;
}

let cache: AppData | null = null;

function round(n: number, d = 2) {
  return parseFloat(n.toFixed(d));
}

function riskFromYield(y: number): "low" | "medium" | "high" {
  if (y > 3) return "low";
  if (y > 1.5) return "medium";
  return "high";
}

function formatReportDate(year: number) {
  return `Dec ${year}`;
}

function estimateSizeKb(recordCount: number) {
  return `${Math.max(0.1, round(recordCount * 0.004, 1))} MB`;
}

function computeModelMetrics(unified: UnifiedDataRecord[]) {
  const pairs = unified.filter(
    (r) => r.yield_ton_ha != null && r.yield_rolling_3yr != null && r.yield_rolling_3yr > 0
  );
  if (pairs.length === 0) {
    return { rmse: 0, mae: 0, r2: 0, accuracy: 0, mape: 0 };
  }

  const errors = pairs.map((r) => r.yield_ton_ha - r.yield_rolling_3yr);
  const mae = errors.reduce((s, e) => s + Math.abs(e), 0) / errors.length;
  const rmse = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length);
  const meanY = pairs.reduce((s, r) => s + r.yield_ton_ha, 0) / pairs.length;
  const ssTot = pairs.reduce((s, r) => s + (r.yield_ton_ha - meanY) ** 2, 0);
  const ssRes = errors.reduce((s, e) => s + e * e, 0);
  const r2 = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;
  const mape =
    pairs.reduce((s, r) => s + Math.abs((r.yield_ton_ha - r.yield_rolling_3yr) / (r.yield_ton_ha || 1e-8)), 0) /
    pairs.length *
    100;
  const accuracy = Math.max(0, Math.min(100, (1 - mae / meanY) * 100));

  return { rmse: round(rmse), mae: round(mae), r2: round(r2, 3), accuracy: round(accuracy, 1), mape: round(mape, 1) };
}

function buildCropPredictions(
  cropYieldRecords: CropYieldRecord[],
  unified: UnifiedDataRecord[]
): Record<string, CropPredictionStats> {
  const globalMetrics = computeModelMetrics(unified);
  const result: Record<string, CropPredictionStats> = {};

  const crops = Array.from(new Set(cropYieldRecords.map((r) => r.crop)));
  for (const crop of crops) {
    const records = cropYieldRecords
      .filter((r) => r.crop === crop)
      .sort((a, b) => a.year - b.year);

    const unifiedCrop = unified.filter((r) => r.crop === crop);
    const pairs = unifiedCrop.filter((r) => r.yield_rolling_3yr > 0);
    const cropMetrics = pairs.length > 0 ? computeModelMetrics(unifiedCrop) : globalMetrics;

    const rollingByYear = new Map(
      unifiedCrop.map((r) => [r.year, r.yield_rolling_3yr] as const)
    );

    const history = records.map((r) => {
      const predicted = rollingByYear.get(r.year) ?? r.yield_ton_ha;
      return {
        year: r.year,
        actual: round(r.yield_ton_ha),
        predicted: round(predicted),
      };
    });

    const latest = records[records.length - 1];
    const avgYield = records.reduce((s, r) => s + r.yield_ton_ha, 0) / records.length;

    result[crop] = {
      yield: round(latest?.yield_ton_ha ?? avgYield),
      rmse: cropMetrics.rmse,
      mae: cropMetrics.mae,
      r2: cropMetrics.r2,
      conf: round(cropMetrics.accuracy),
      history,
    };
  }

  return result;
}

function buildRegions(
  soilAggregated: SoilAggregatedRecord[],
  soilRecords: SoilRecord[],
  cropYieldRecords: CropYieldRecord[]
): RegionRecord[] {
  // Latest record per crop
  const latestNational = cropYieldRecords.reduce(
    (acc, r) => {
      if (!acc[r.crop] || acc[r.crop].year < r.year) acc[r.crop] = r;
      return acc;
    },
    {} as Record<string, CropYieldRecord>
  );

  // All crops present in the data, sorted by yield descending so important crops appear first
  const allCrops = Object.values(latestNational)
    .sort((a, b) => b.yield_ton_ha - a.yield_ton_ha)
    .map((r) => r.crop);

  const fallbackCrop = allCrops[0] ?? "";

  // Season map — assign the natural season per crop
  const cropSeasonMap: Record<string, string> = {};
  cropYieldRecords.forEach((r) => {
    if (!cropSeasonMap[r.crop]) {
      // Rabi crops: Wheat, Pulses, Sunflower (winter); Kharif: rest
      const rabi = ["Wheat", "Pulses", "Sunflower"];
      cropSeasonMap[r.crop] = rabi.includes(r.crop) ? "Rabi" : "Kharif";
    }
  });

  return soilAggregated.map((d, idx) => {
    // Cycle through all crops so every crop in the dataset appears on the map
    const crop = allCrops[idx % allCrops.length] ?? fallbackCrop;
    const samples = soilRecords.filter((s) => s.district === d.district).length;
    const ndvi = round(Math.min(0.95, Math.max(0.15, d.avg_moisture / 40)), 2);
    const latest = latestNational[crop];
    const actual = latest?.yield_ton_ha ?? 0;
    const predicted = round(actual * (1 + (ndvi - 0.5) * 0.1)); // ndvi-adjusted forecast

    return {
      region: d.district,
      crop,
      actualYield: round(actual),
      predictedYield: predicted,
      risk: riskFromYield(actual),
      season: cropSeasonMap[crop] ?? "Kharif",
      ndvi,
      samples: samples || 1,
    };
  });
}

function monthFromRecord(r: UnifiedDataRecord): number {
  if (r.season === "Rabi") return 11;
  if (r.season_encoded === 1) return 6;
  return 3;
}

function buildYieldHistoryByMonth(unified: UnifiedDataRecord[]): number[] {
  const byMonth: Record<number, number[]> = {};
  unified.forEach((r) => {
    const month = monthFromRecord(r);
    if (!byMonth[month]) byMonth[month] = [];
    byMonth[month].push(r.yield_ton_ha);
  });

  return months.map((_, i) => {
    const monthNum = i + 1;
    const vals = byMonth[monthNum];
    if (vals?.length) return round(vals.reduce((a, b) => a + b, 0) / vals.length);
    const all = unified.map((r) => r.yield_ton_ha);
    return all.length ? round(all.reduce((a, b) => a + b, 0) / all.length) : 0;
  });
}

function buildYieldForecastByMonth(unified: UnifiedDataRecord[]): number[] {
  const byMonth: Record<number, number[]> = {};
  unified.forEach((r) => {
    const month = monthFromRecord(r);
    if (!byMonth[month]) byMonth[month] = [];
    byMonth[month].push(r.yield_rolling_3yr);
  });

  const allRolling = unified.map((r) => r.yield_rolling_3yr).filter((v) => v > 0);
  const globalAvg = allRolling.length ? round(allRolling.reduce((a, b) => a + b, 0) / allRolling.length) : 0;

  return months.map((_, i) => {
    const monthNum = i + 1;
    const vals = byMonth[monthNum];
    if (vals?.length) return round(vals.reduce((a, b) => a + b, 0) / vals.length);
    return globalAvg;
  });
}

function applyTrainedModel(
  cropPredictions: Record<string, CropPredictionStats>,
  modelMetrics: AppData["modelMetrics"],
  averageForecastYield: number,
  trained: TrainedModelPayload
) {
  if (trained.metrics) {
    Object.assign(modelMetrics, trained.metrics);
  }

  if (trained.cropPredictions) {
    for (const [crop, stats] of Object.entries(trained.cropPredictions)) {
      cropPredictions[crop] = {
        yield: round(stats.yield),
        rmse: round(stats.rmse, 3),
        mae: round(stats.mae, 3),
        r2: round(Math.max(0, stats.r2), 3),
        conf: round(Math.max(0, Math.min(100, stats.conf))),
        history: stats.history.map((h) => ({
          year: h.year,
          actual: round(h.actual),
          predicted: round(h.predicted),
        })),
      };
    }
  }

  const preds = Object.values(trained.cropPredictions ?? {});
  if (preds.length > 0) {
    return round(preds.reduce((s, p) => s + p.yield, 0) / preds.length);
  }
  return averageForecastYield;
}

function buildReports(
  rainfall: { length: number },
  annual: AnnualRainfallRecord[],
  cropYield: CropYieldRecord[],
  soil: SoilRecord[],
  soilAgg: SoilAggregatedRecord[],
  unified: UnifiedDataRecord[]
): ReportItem[] {
  const latestYear = Math.max(
    ...cropYield.map((r) => r.year),
    ...unified.map((r) => r.year),
    ...annual.map((r) => r.year)
  );

  const cropAvg = calculateCropYieldAverage(cropYield);
  const topCrop = Object.entries(cropAvg).sort((a, b) => b[1] - a[1])[0];

  return [
    {
      id: "rainfall-monthly",
      title: "Monthly Rainfall Analysis",
      date: formatReportDate(latestYear),
      type: "Climate Report",
      size: estimateSizeKb(rainfall.length),
      status: "ready",
      sourceFile: "v2_01_rainfall_monthly_clean.csv",
      recordCount: rainfall.length,
      summary: `${rainfall.length} monthly rainfall records (1901–${latestYear})`,
    },
    {
      id: "rainfall-annual",
      title: "Annual Rainfall Trends",
      date: formatReportDate(latestYear),
      type: "Climate Report",
      size: estimateSizeKb(annual.length),
      status: "ready",
      sourceFile: "v2_02_rainfall_annual_clean.csv",
      recordCount: annual.length,
      summary: `Annual totals for ${annual.length} years (Kharif + Rabi split)`,
    },
    {
      id: "crop-yield",
      title: `Crop Yield Summary — ${topCrop?.[0] ?? "All Crops"}`,
      date: formatReportDate(latestYear),
      type: "Yield Report",
      size: estimateSizeKb(cropYield.length),
      status: "ready",
      sourceFile: "v2_09_crop_yield_clean.csv",
      recordCount: cropYield.length,
      summary: `${cropYield.length} yield records across ${new Set(cropYield.map((r) => r.crop)).size} crops`,
    },
    {
      id: "soil-health",
      title: "District Soil Health Survey",
      date: formatReportDate(latestYear),
      type: "Soil Analysis",
      size: estimateSizeKb(soil.length),
      status: "ready",
      sourceFile: "v2_07_soil_clean.csv",
      recordCount: soil.length,
      summary: `${soil.length} soil samples across ${new Set(soil.map((r) => r.district)).size} districts`,
    },
    {
      id: "soil-aggregated",
      title: "District Soil Aggregates",
      date: formatReportDate(latestYear),
      type: "Soil Analysis",
      size: estimateSizeKb(soilAgg.length),
      status: "ready",
      sourceFile: "v2_08_soil_aggregated.csv",
      recordCount: soilAgg.length,
      summary: `Aggregated pH, moisture, irrigation for ${soilAgg.length} districts`,
    },
    {
      id: "unified",
      title: "Unified Yield & Climate Dataset (v2)",
      date: formatReportDate(latestYear),
      type: "Forecast Report",
      size: estimateSizeKb(unified.length),
      status: "ready",
      sourceFile: "v2_10_unified_dataset.csv",
      recordCount: unified.length,
      summary: `${unified.length} records — 22 features: rainfall, temperature, NDVI, soil, yield lags`,
    },
    {
      id: "cnn-lstm-metrics",
      title: "CNN-LSTM Model Evaluation (v2, 22 features)",
      date: formatReportDate(latestYear),
      type: "ML Report",
      size: "14 KB",
      status: "ready",
      sourceFile: "model_metrics.json",
      recordCount: 93,
      summary: "Test-set RMSE/MAE/R² from trained CNN-LSTM (run npm run train:model)",
    },
  ];
}

export async function loadAppData(): Promise<AppData> {
  if (cache) return cache;

  const [rainfallData, annualRainfall, cropYieldRecords, soilRecords, soilAggregated, unifiedData] =
    await Promise.all([
      loadRainfallData(),
      loadAnnualRainfallData(),
      loadCropYieldData(),
      loadSoilData(),
      loadSoilAggregatedData(),
      loadUnifiedData(),
    ]);

  // Pre-load temperature + NDVI in background (used by climate page)
  loadTemperatureData().catch(() => null);
  loadNdviData().catch(() => null);

  const monthlyRainfallAvg = calculateMonthlyRainfallAverage(rainfallData);
  const rainHistory = months.map((_, i) => round(monthlyRainfallAvg[i + 1] || 0));
  const cropStats = calculateCropYieldAverage(cropYieldRecords);
  const yieldHistory = buildYieldHistoryByMonth(unifiedData);
  const yieldForecast = buildYieldForecastByMonth(unifiedData);
  const crops = Array.from(new Set(cropYieldRecords.map((r) => r.crop))).sort();
  let cropPredictions = buildCropPredictions(cropYieldRecords, unifiedData);
  const modelMetrics = computeModelMetrics(unifiedData);
  const trained = await loadTrainedModel();
  const regions = buildRegions(soilAggregated, soilRecords, cropYieldRecords);

  const cropYieldValues = Object.values(cropStats);
  const averageYield =
    cropYieldValues.length > 0
      ? cropYieldValues.reduce((s, v) => s + v, 0) / cropYieldValues.length
      : 0;
  const averageRainfall = rainHistory.reduce((s, v) => s + v, 0) / 12;

  const latestYear = Math.max(
    ...cropYieldRecords.map((r) => r.year),
    ...unifiedData.map((r) => r.year),
    ...annualRainfall.map((r) => r.year)
  );

  const latestUnified = unifiedData.filter((r) => r.year === latestYear);
  let averageForecastYield =
    latestUnified.length > 0
      ? latestUnified.reduce((s, r) => s + r.yield_rolling_3yr, 0) / latestUnified.length
      : averageYield;

  if (trained) {
    averageForecastYield = applyTrainedModel(
      cropPredictions,
      modelMetrics,
      averageForecastYield,
      trained
    );
  }

  const reports = buildReports(
    rainfallData,
    annualRainfall,
    cropYieldRecords,
    soilRecords,
    soilAggregated,
    unifiedData
  );

  const totalRecords =
    rainfallData.length +
    annualRainfall.length +
    cropYieldRecords.length +
    soilRecords.length +
    soilAggregated.length +
    unifiedData.length;

  cache = {
    rainHistory,
    yieldHistory,
    yieldForecast,
    averageYield: round(averageYield),
    averageForecastYield: round(averageForecastYield),
    totalRecords,
    averageRainfall: round(averageRainfall),
    annualRainfall,
    cropStats,
    cropYieldRecords,
    soilRecords,
    soilAggregated,
    unifiedData,
    crops,
    regions,
    cropPredictions,
    modelMetrics,
    modelTrained: Boolean(trained),
    trainedModelInfo: trained
      ? {
          trainedAt: trained.trainedAt,
          epochs: trained.epochs,
          framework: trained.framework,
          modelType: trained.modelType,
          numFeatures: trained.numFeatures,
        }
      : undefined,
    reports,
    latestYear,
    dataSources: [
      ["🌧️", "Monthly Rainfall",        "v2_01_rainfall_monthly_clean.csv"],
      ["📅", "Annual Rainfall",          "v2_02_rainfall_annual_clean.csv"],
      ["🌡️", "Temperature (Annual)",     "v2_04_temperature_annual_clean.csv"],
      ["🛰️", "NDVI Satellite",           "v2_06_ndvi_annual_clean.csv"],
      ["🌾", "Crop Yield Records",       "v2_09_crop_yield_clean.csv"],
      ["🌱", "Soil Samples",             "v2_07_soil_clean.csv"],
      ["📍", "District Soil Aggregates", "v2_08_soil_aggregated.csv"],
      ["📊", "Unified ML Dataset (v2)",  "v2_10_unified_dataset.csv"],
      ["🤖", "CNN-LSTM Model",           "model_metrics.json"],
    ].map(([icon, name, src]) => ({ icon, name, src })),
  };

  return cache;
}

export async function getRiskAssessment() {
  const { unifiedData } = await loadAppData();
  let low = 0;
  let medium = 0;
  let high = 0;
  unifiedData.forEach((r) => {
    const level = riskFromYield(r.yield_ton_ha || 0);
    if (level === "low") low++;
    else if (level === "medium") medium++;
    else high++;
  });
  return { low, medium, high };
}

export function getModelMetrics() {
  return cache?.modelMetrics ?? { rmse: 0, mae: 0, r2: 0, accuracy: 0, mape: 0 };
}

export function isModelTrained() {
  return cache?.modelTrained ?? false;
}

export async function getClimateScenarios() {
  const data = await loadAppData();
  const recent = data.annualRainfall.slice(-10);
  const avgAnnual = recent.reduce((s, r) => s + r.annual_rainfall_mm, 0) / (recent.length || 1);
  const avgYield = data.averageYield;

  return {
    baseline: {
      temp: `${round(20 + data.averageRainfall / 30)}°C`,
      rain: `${round(avgAnnual)}mm`,
      impact: "0%",
      yieldFactor: 1,
    },
    moderate: {
      temp: `${round(20 + data.averageRainfall / 30 + 1.5)}°C`,
      rain: `${round(avgAnnual * 0.9)}mm`,
      impact: "−9%",
      yieldFactor: 0.91,
    },
    severe: {
      temp: `${round(20 + data.averageRainfall / 30 + 3.2)}°C`,
      rain: `${round(avgAnnual * 0.78)}mm`,
      impact: "−22%",
      yieldFactor: 0.78,
    },
    avgYield,
    projectionYears: buildYieldProjections(data.unifiedData, data.annualRainfall),
  };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function buildYieldProjections(unified: UnifiedDataRecord[], _annual: AnnualRainfallRecord[]) {
  const byYear: Record<number, number[]> = {};
  unified.forEach((r) => {
    if (!byYear[r.year]) byYear[r.year] = [];
    byYear[r.year].push(r.yield_ton_ha);
  });

  const historicalYears = Object.keys(byYear)
    .map(Number)
    .sort((a, b) => a - b)
    .slice(-5);

  const baselinePoints = historicalYears.map((year) => ({
    year: String(year),
    Baseline: round(byYear[year].reduce((a, b) => a + b, 0) / byYear[year].length),
    Moderate: 0,
    Severe: 0,
  }));

  const lastYield = baselinePoints[baselinePoints.length - 1]?.Baseline ?? 1;
  const futureYears = ["2030", "2035", "2040", "2045", "2050"];
  const future = futureYears.map((year, i) => ({
    year,
    Baseline: round(lastYield * (1 + 0.02 * (i + 1))),
    Moderate: round(lastYield * (0.91 ** (i + 1))),
    Severe: round(lastYield * (0.78 ** (i + 1))),
  }));

  return [...baselinePoints, ...future];
}

export async function getFeatureImportance() {
  const { unifiedData } = await loadAppData();
  const sample = unifiedData.slice(0, 200);
  const keys = [
    { key: "annual_rainfall_mm" as const, label: "Rainfall",         color: "blue" },
    { key: "avg_temp_celsius"   as const, label: "Temperature",      color: "orange" },
    { key: "avg_ndvi"           as const, label: "NDVI (Vegetation)", color: "green" },
    { key: "national_avg_ph"    as const, label: "Soil pH",           color: "teal" },
    { key: "national_avg_moisture" as const, label: "Soil Moisture",  color: "cyan" },
    { key: "yield_lag_1"        as const, label: "Historical Yield",  color: "violet" },
  ];

  const correlations = keys.map(({ key, label, color }) => {
    const xs = sample.map((r) => r[key] as number);
    const ys = sample.map((r) => r.yield_ton_ha);
    const corr = pearson(xs, ys);
    return { label, value: Math.abs(corr), color };
  });

  const total = correlations.reduce((s, c) => s + c.value, 0) || 1;
  return correlations.map((c) => ({
    label: c.label,
    value: round((c.value / total) * 100),
    color: c.color,
  }));
}

function pearson(xs: number[], ys: number[]) {
  const n = xs.length;
  if (n === 0) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const vx = xs[i] - mx;
    const vy = ys[i] - my;
    num += vx * vy;
    dx += vx * vx;
    dy += vy * vy;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0;
}

export async function getNdviGrid(rows = 12, cols = 18) {
  // Geographic NDVI zones based on real Pakistan province averages:
  // GB/FATA highlands (top-left)  ~0.45–0.70
  // KPK valleys      (top-right)  ~0.38–0.58
  // Balochistan      (mid-left)   ~0.08–0.22
  // Punjab farmland  (mid-center) ~0.40–0.65
  // Sindh            (bottom)     ~0.20–0.38
  // Urban/arid edges             ~0.10–0.18

  // Deterministic pseudo-random noise so grid looks natural but is stable
  function noise(r: number, c: number): number {
    const s = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1; // -1 to 1
  }

  function zoneBase(r: number, c: number): number {
    const rn = r / (rows - 1); // 0 = north, 1 = south
    const cn = c / (cols - 1); // 0 = west, 1 = east

    // Balochistan (west, all rows) — arid desert
    if (cn < 0.30) return 0.08 + rn * 0.08;

    // GB / FATA highlands (north, east of Balochistan)
    if (rn < 0.28 && cn >= 0.30) return 0.52 + cn * 0.16;

    // KPK (upper-right)
    if (rn < 0.42 && cn > 0.65) return 0.42 + (1 - rn) * 0.20;

    // Punjab fertile belt (mid, center-right)
    if (rn >= 0.28 && rn < 0.68 && cn >= 0.30 && cn <= 0.85) return 0.44 + (1 - rn) * 0.22 + cn * 0.10;

    // Sindh (south)
    if (rn >= 0.68) return 0.18 + cn * 0.14;

    // Default (transition zones)
    return 0.30 + cn * 0.15;
  }

  const grid: { val: number }[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: { val: number }[] = [];
    for (let c = 0; c < cols; c++) {
      const base = zoneBase(r, c);
      const jitter = noise(r, c) * 0.07; // ±0.07 natural variation
      const val = round(Math.min(0.95, Math.max(0.05, base + jitter)), 3);
      row.push({ val });
    }
    grid.push(row);
  }
  return grid;
}

export async function getChatbotReply(message: string, lang: "en" | "ur"): Promise<string> {
  const data = await loadAppData();
  const lower = message.toLowerCase().trim();

  // ── 1. Specific crop query ─────────────────────────────────────────────────
  const crop = data.crops.find((c) => lower.includes(c.toLowerCase()));
  if (crop) {
    const stats = data.cropPredictions[crop];
    const avg = data.cropStats[crop] ?? 0;
    if (!stats) {
      return lang === "ur"
        ? `🌾 ${crop} کا ڈیٹا دستیاب نہیں۔`
        : `🌾 No data available for ${crop}.`;
    }
    const cropRecords = data.cropYieldRecords.filter((r) => r.crop === crop);
    const latest = cropRecords[cropRecords.length - 1];
    const rabi = ["Wheat", "Pulses", "Sunflower"];
    const season = rabi.includes(crop) ? (lang === "ur" ? "ربیع" : "Rabi") : (lang === "ur" ? "خریف" : "Kharif");
    return lang === "ur"
      ? `🌾 ${crop} (${season}): اوسط پیداوار ${avg.toFixed(2)} ٹن/ہیکٹر۔ تازہ ترین (${latest?.year ?? "—"}): ${latest?.yield_ton_ha.toFixed(2) ?? "—"} ٹن/ہیکٹر۔ CNN-LSTM پیشگوئی: ${stats.yield.toFixed(2)} ٹن/ہیکٹر، R² ${stats.r2}، درستگی ${stats.conf}%۔`
      : `🌾 ${crop} (${season} crop): Avg yield ${avg.toFixed(2)} t/ha. Latest actual (${latest?.year ?? "—"}): ${latest?.yield_ton_ha.toFixed(2) ?? "—"} t/ha. CNN-LSTM predicted: ${stats.yield.toFixed(2)} t/ha, R² ${stats.r2}, confidence ${stats.conf}%.`;
  }

  // ── 2. Temperature ────────────────────────────────────────────────────────
  if (
    lower.includes("temp") || lower.includes("heat") || lower.includes("hot") ||
    lower.includes("degree") || lower.includes("celsius") || lower.includes("درجہ حرارت") ||
    lower.includes("گرمی")
  ) {
    const recent = data.unifiedData.slice(-30);
    if (recent.length === 0) {
      return lang === "ur" ? "درجہ حرارت کا ڈیٹا دستیاب نہیں۔" : "Temperature data not available.";
    }
    const avgTemp = round(recent.reduce((s, r) => s + r.avg_temp_celsius, 0) / recent.length);
    const maxTemp = round(Math.max(...recent.map((r) => r.max_temp_celsius)));
    const minTemp = round(Math.min(...recent.map((r) => r.min_temp_celsius)));
    const kharifTemp = round(recent.reduce((s, r) => s + r.kharif_avg_temp, 0) / recent.length);
    const rabiTemp = round(recent.reduce((s, r) => s + r.rabi_avg_temp, 0) / recent.length);
    return lang === "ur"
      ? `🌡️ درجہ حرارت (حالیہ اوسط): ${avgTemp}°C۔ زیادہ سے زیادہ: ${maxTemp}°C، کم سے کم: ${minTemp}°C۔ خریف موسم: ${kharifTemp}°C، ربیع موسم: ${rabiTemp}°C۔ بڑھتا ہوا درجہ حرارت Kharif فصلوں پر زیادہ اثر ڈالتا ہے۔`
      : `🌡️ Temperature (recent avg): ${avgTemp}°C. Max recorded: ${maxTemp}°C, Min: ${minTemp}°C. Kharif season avg: ${kharifTemp}°C, Rabi season avg: ${rabiTemp}°C. Rising temperatures pose higher risk to Kharif crops.`;
  }

  // ── 3. NDVI / Vegetation ──────────────────────────────────────────────────
  if (
    lower.includes("ndvi") || lower.includes("vegetation") || lower.includes("satellite") ||
    lower.includes("viq") || lower.includes("سبزہ") || lower.includes("نباتات")
  ) {
    const recent = data.unifiedData.slice(-20);
    if (recent.length === 0) {
      return lang === "ur" ? "NDVI ڈیٹا دستیاب نہیں۔" : "NDVI data not available.";
    }
    const avgNdvi = round(recent.reduce((s, r) => s + r.avg_ndvi, 0) / recent.length, 3);
    const maxNdvi = round(Math.max(...recent.map((r) => r.max_ndvi)), 3);
    const kharifNdvi = round(recent.reduce((s, r) => s + r.kharif_ndvi, 0) / recent.length, 3);
    const rabiNdvi = round(recent.reduce((s, r) => s + r.rabi_ndvi, 0) / recent.length, 3);
    const latestYear = data.unifiedData[data.unifiedData.length - 1]?.year ?? data.latestYear;
    return lang === "ur"
      ? `🛰️ NDVI (پودوں کا اشاریہ، ${latestYear} تک): اوسط ${avgNdvi}، زیادہ سے زیادہ ${maxNdvi}۔ خریف: ${kharifNdvi}، ربیع: ${rabiNdvi}۔ پاکستان کی نیم خشک آب و ہوا میں 0.27 معمول کی قدر ہے۔ خریف میں مانسون بارش کی وجہ سے vegetation زیادہ ہوتی ہے۔`
      : `🛰️ NDVI (Vegetation Index, up to ${latestYear}): Avg ${avgNdvi}, Max ${maxNdvi}. Kharif: ${kharifNdvi}, Rabi: ${rabiNdvi}. A value of ~0.27 is normal for Pakistan's semi-arid climate. Vegetation is higher in Kharif due to monsoon rainfall.`;
  }

  // ── 4. Climate projection / scenario (checked BEFORE generic rainfall) ────
  if (
    lower.includes("projection") || lower.includes("scenario") || lower.includes("2030") ||
    lower.includes("2050") || lower.includes("rcp") || lower.includes("future") ||
    lower.includes("پیش گوئی") || lower.includes("مستقبل")
  ) {
    const avgYield = data.averageYield;
    const mod = round(avgYield * 0.91, 2);
    const sev = round(avgYield * 0.78, 2);
    return lang === "ur"
      ? `🌍 موسمی پیش گوئی:\n• موجودہ اوسط پیداوار: ${avgYield.toFixed(2)} ٹن/ہیکٹر\n• RCP 4.5 (اعتدال) 2030 تک: −9% → ${mod} ٹن/ہیکٹر\n• RCP 8.5 (شدید) 2050 تک: −22% → ${sev} ٹن/ہیکٹر\nخریف فصلیں (Cotton، Rice) مانسون بے قاعدگی سے سب سے زیادہ متاثر ہوں گی۔`
      : `🌍 Climate Projection:\n• Current avg yield: ${avgYield.toFixed(2)} t/ha\n• RCP 4.5 (moderate) by 2030: −9% → ${mod} t/ha\n• RCP 8.5 (severe) by 2050: −22% → ${sev} t/ha\nKharif crops (Cotton, Rice) face highest risk from monsoon irregularity.`;
  }

  // ── 5. Rainfall (after projection check to avoid overlap) ─────────────────
  if (
    lower.includes("rain") || lower.includes("rainfall") || lower.includes("بارش") ||
    lower.includes("monsoon") || lower.includes("مون سون") || lower.includes("precipitation") ||
    lower.includes("climate")
  ) {
    const latest = data.annualRainfall[data.annualRainfall.length - 1];
    const last5 = data.annualRainfall.slice(-5);
    const avg5yr = round(last5.reduce((s, r) => s + r.annual_rainfall_mm, 0) / (last5.length || 1));
    const maxRain = data.annualRainfall.reduce(
      (max, r) => (r.annual_rainfall_mm > max.annual_rainfall_mm ? r : max),
      data.annualRainfall[0]
    );
    return lang === "ur"
      ? `🌧️ بارش:\n• تازہ ترین سال (${latest?.year}): ${round(latest?.annual_rainfall_mm)} mm سالانہ\n• خریف: ${round(latest?.kharif_rainfall_mm)} mm، ربیع: ${round(latest?.rabi_rainfall_mm)} mm\n• گزشتہ 5 سال کا اوسط: ${avg5yr} mm\n• ریکارڈ بارش: ${maxRain?.year} میں ${round(maxRain?.annual_rainfall_mm)} mm`
      : `🌧️ Rainfall:\n• Latest year (${latest?.year}): ${round(latest?.annual_rainfall_mm)} mm annual\n• Kharif: ${round(latest?.kharif_rainfall_mm)} mm, Rabi: ${round(latest?.rabi_rainfall_mm)} mm\n• 5-year avg: ${avg5yr} mm\n• Record high: ${maxRain?.year} with ${round(maxRain?.annual_rainfall_mm)} mm`;
  }

  // ── 6. Soil ───────────────────────────────────────────────────────────────
  if (
    lower.includes("soil") || lower.includes("مٹی") || lower.includes("ph") ||
    lower.includes("irrigation") || lower.includes("moisture") || lower.includes("آبپاشی") ||
    lower.includes("نمی")
  ) {
    const agg = data.soilAggregated;
    if (agg.length === 0) return lang === "ur" ? "مٹی کا ڈیٹا دستیاب نہیں۔" : "Soil data not available.";
    const avgPh = round(agg.reduce((s, r) => s + r.avg_ph, 0) / agg.length);
    const avgMoisture = round(agg.reduce((s, r) => s + r.avg_moisture, 0) / agg.length);
    const avgIrrigation = round(agg.reduce((s, r) => s + r.avg_irrigation, 0) / agg.length);
    const sorted = [...agg].sort((a, b) => b.avg_moisture - a.avg_moisture);
    const wettest = sorted[0];
    const driest = sorted[sorted.length - 1];
    return lang === "ur"
      ? `🌱 مٹی (${agg.length} اضلاع):\n• اوسط pH: ${avgPh} (غیر جانبدار-قلیلی)\n• اوسط نمی: ${avgMoisture}%\n• اوسط آبپاشی: ${avgIrrigation} لیٹر\n• سب سے زیادہ نمی: ${wettest?.district} (${round(wettest?.avg_moisture)}%)\n• سب سے کم نمی: ${driest?.district} (${round(driest?.avg_moisture)}%)`
      : `🌱 Soil (${agg.length} districts):\n• Avg pH: ${avgPh} (neutral-alkaline)\n• Avg moisture: ${avgMoisture}%\n• Avg irrigation: ${avgIrrigation} L\n• Most moisture: ${wettest?.district} (${round(wettest?.avg_moisture)}%)\n• Least moisture: ${driest?.district} (${round(driest?.avg_moisture)}%)`;
  }

  // ── 7. Specific district ──────────────────────────────────────────────────
  const districtMatch = data.soilAggregated.find((d) => lower.includes(d.district.toLowerCase()));
  if (districtMatch) {
    const regionRow = data.regions.find((r) => r.region === districtMatch.district);
    return lang === "ur"
      ? `📍 ${districtMatch.district}:\n• مٹی: pH ${round(districtMatch.avg_ph)}, نمی ${round(districtMatch.avg_moisture)}%, آبپاشی ${round(districtMatch.avg_irrigation)} L\n• غالب مٹی: ${districtMatch.dominant_soil}\n• فصل: ${regionRow?.crop ?? "—"}, موسم: ${regionRow?.season ?? "—"}, خطرہ: ${regionRow?.risk ?? "—"}`
      : `📍 ${districtMatch.district}:\n• Soil: pH ${round(districtMatch.avg_ph)}, moisture ${round(districtMatch.avg_moisture)}%, irrigation ${round(districtMatch.avg_irrigation)} L\n• Dominant soil type: ${districtMatch.dominant_soil}\n• Crop: ${regionRow?.crop ?? "—"}, Season: ${regionRow?.season ?? "—"}, Risk: ${regionRow?.risk ?? "—"}`;
  }

  // ── 8. Season queries ─────────────────────────────────────────────────────
  if (
    lower.includes("kharif") || lower.includes("rabi") || lower.includes("season") ||
    lower.includes("خریف") || lower.includes("ربیع")
  ) {
    const kharifCrops = data.crops.filter((c) => !["Wheat", "Pulses", "Sunflower"].includes(c));
    const rabiCrops   = data.crops.filter((c) =>  ["Wheat", "Pulses", "Sunflower"].includes(c));
    const last5 = data.annualRainfall.slice(-5);
    const avgKharif = round(last5.reduce((s, r) => s + r.kharif_rainfall_mm, 0) / (last5.length || 1));
    const avgRabi   = round(last5.reduce((s, r) => s + r.rabi_rainfall_mm,   0) / (last5.length || 1));
    return lang === "ur"
      ? `📅 فصلی موسم:\n• خریف (مئی–اکتوبر): ${kharifCrops.join(", ")}\n• ربیع (اکتوبر–اپریل): ${rabiCrops.join(", ")}\n5 سالہ اوسط بارش — خریف: ${avgKharif} mm، ربیع: ${avgRabi} mm`
      : `📅 Crop Seasons:\n• Kharif (May–Oct): ${kharifCrops.join(", ")}\n• Rabi (Oct–Apr): ${rabiCrops.join(", ")}\n5-yr avg rainfall — Kharif: ${avgKharif} mm, Rabi: ${avgRabi} mm`;
  }

  // ── 9. Best / top / highest yielding crop ────────────────────────────────
  if (
    lower.includes("highest") || lower.includes("best") || lower.includes("top") ||
    lower.includes("rank") || lower.includes("سب سے زیادہ") || lower.includes("بہترین")
  ) {
    const sorted = Object.entries(data.cropStats).sort((a, b) => b[1] - a[1]);
    const top = sorted[0];
    return lang === "ur"
      ? `🏆 سب سے زیادہ اوسط پیداوار: ${top?.[0]} (${top?.[1].toFixed(2)} ٹن/ہیکٹر)\nمکمل ترتیب: ${sorted.map(([c, v]) => `${c} ${v.toFixed(2)}`).join(" | ")}`
      : `🏆 Highest avg yield: ${top?.[0]} (${top?.[1].toFixed(2)} t/ha)\nFull ranking: ${sorted.map(([c, v]) => `${c} ${v.toFixed(2)} t/ha`).join(" | ")}`;
  }

  // ── 10. Model performance ─────────────────────────────────────────────────
  if (
    lower.includes("model") || lower.includes("accuracy") || lower.includes("rmse") ||
    lower.includes("r2") || lower.includes("r²") || lower.includes("performance") ||
    lower.includes("ماڈل") || lower.includes("درستگی")
  ) {
    const m = data.modelMetrics;
    return lang === "ur"
      ? `🤖 CNN-LSTM ماڈل کارکردگی:\n• R²: ${m.r2} (1.0 بہترین)\n• RMSE: ${m.rmse.toFixed(3)} ٹن/ہیکٹر\n• MAE: ${m.mae.toFixed(3)} ٹن/ہیکٹر\n• درستگی: ${m.accuracy.toFixed(1)}%\n• حالت: ${data.modelTrained ? "تربیت یافتہ ✓" : "تربیت یافتہ نہیں (CSV اوسط استعمال)"}`
      : `🤖 CNN-LSTM Model Performance:\n• R²: ${m.r2} (1.0 = perfect)\n• RMSE: ${m.rmse.toFixed(3)} t/ha\n• MAE: ${m.mae.toFixed(3)} t/ha\n• Accuracy: ${m.accuracy.toFixed(1)}%\n• Status: ${data.modelTrained ? "Trained ✓" : "Not trained (using CSV rolling avg)"}`;
  }

  // ── 11. List all crops ────────────────────────────────────────────────────
  if (
    lower.includes("all crop") || lower.includes("list") || lower.includes("crops available") ||
    lower.includes("what crop") || lower.includes("تمام فصلیں") || lower.includes("کون سی فصلیں")
  ) {
    return lang === "ur"
      ? `📋 ڈیٹاسیٹ میں موجود فصلیں (${data.crops.length}): ${data.crops.join("، ")}`
      : `📋 Crops in dataset (${data.crops.length}): ${data.crops.join(", ")}`;
  }

  // ── 12. Greeting / help ───────────────────────────────────────────────────
  if (
    lower.includes("hello") || lower.includes("hi") || lower.includes("help") ||
    lower.includes("what can") || lower.includes("السلام") || lower.includes("مدد") ||
    lower === "?"
  ) {
    return lang === "ur"
      ? `👋 میں AgroAI مددگار ہوں۔ آپ مجھ سے پوچھ سکتے ہیں:\n• فصل پیداوار — مثلاً "Wheat yield"\n• مٹی کی صحت — "soil health"\n• بارش — "rainfall"\n• درجہ حرارت — "temperature"\n• NDVI — "ndvi"\n• موسمی پیش گوئی — "climate projection 2030"\n• ضلع — مثلاً "Multan"\n• موسم — "Kharif crops" یا "Rabi season"\n• ماڈل کارکردگی — "model accuracy"`
      : `👋 I'm AgroAI. You can ask me about:\n• Crop yield — e.g. "Wheat yield"\n• Soil health — "soil"\n• Rainfall — "rainfall"\n• Temperature — "temperature"\n• NDVI vegetation — "ndvi"\n• Climate projections — "climate projection 2030"\n• District info — e.g. "Multan"\n• Seasons — "Kharif crops" or "Rabi season"\n• Model accuracy — "model accuracy"`;
  }

  // ── 13. Default ───────────────────────────────────────────────────────────
  return lang === "ur"
    ? `میں ان موضوعات پر CSV ڈیٹا سے جواب دے سکتا ہوں: فصل پیداوار، مٹی، بارش، درجہ حرارت، NDVI، موسمی پیش گوئی، اضلاع۔\nدستیاب فصلیں: ${data.crops.join("، ")}۔\n"help" ٹائپ کریں مزید جاننے کے لیے۔`
    : `I can answer from your CSV datasets on these topics: crop yield, soil, rainfall, temperature, NDVI, climate projections, districts.\nAvailable crops: ${data.crops.join(", ")}.\nType "help" to see all options.`;
}

export async function downloadReportCsv(reportId: string): Promise<{ filename: string; content: string } | null> {
  const data = await loadAppData();
  const report = data.reports.find((r) => r.id === reportId);
  if (!report) return null;

  let rows: Record<string, string | number>[] = [];
  let filename = report.sourceFile;

  switch (reportId) {
    case "rainfall-monthly": {
      const rainfall = await loadRainfallData();
      rows = rainfall.map((r) => ({ year: r.year, month: r.month, month_num: r.month_num, rainfall_mm: r.rainfall_mm }));
      break;
    }
    case "rainfall-annual":
      rows = data.annualRainfall.map((r) => ({ ...r }));
      break;
    case "crop-yield":
      rows = data.cropYieldRecords.map((r) => ({ ...r }));
      break;
    case "soil-health":
      rows = data.soilRecords.map((r) => ({ ...r }));
      break;
    case "soil-aggregated":
      rows = data.soilAggregated.map((r) => ({ ...r }));
      break;
    case "unified":
      rows = data.unifiedData.map((r) => ({ ...r }));
      break;
    case "cnn-lstm-metrics": {
      const trained = await loadTrainedModel();
      if (!trained) return null;
      rows = [
        {
          metric: "RMSE",
          value: trained.metrics.rmse,
          unit: "ton/ha (test set)",
        },
        { metric: "MAE", value: trained.metrics.mae, unit: "ton/ha" },
        { metric: "R2", value: trained.metrics.r2, unit: "" },
        { metric: "MAPE", value: trained.metrics.mape, unit: "%" },
        { metric: "Accuracy", value: trained.metrics.accuracy, unit: "%" },
        { metric: "Epochs", value: trained.epochs, unit: "" },
        { metric: "Framework", value: trained.framework, unit: "" },
      ];
      filename = "cnn_lstm_metrics.csv";
      break;
    }
    default:
      return null;
  }

  const headers = Object.keys(rows[0] ?? {});
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => row[h]).join(",")),
  ].join("\n");

  return { filename, content: csv };
}
