import Papa from 'papaparse';

// ─── Interfaces ──────────────────────────────────────────────────────────────

export interface RainfallRecord {
  year: number;
  month: string;
  month_num: number;
  rainfall_mm: number;
}

export interface AnnualRainfallRecord {
  year: number;
  annual_rainfall_mm: number;
  avg_monthly_rainfall_mm: number;
  max_monthly_rainfall_mm: number;
  kharif_rainfall_mm: number;
  rabi_rainfall_mm: number;
}

export interface TemperatureRecord {
  year: number;
  avg_temp_celsius: number;
  max_temp_celsius: number;
  min_temp_celsius: number;
  kharif_avg_temp: number;
  rabi_avg_temp: number;
}

export interface NdviRecord {
  year: number;
  avg_ndvi: number;
  max_ndvi: number;
  min_ndvi: number;
  avg_viq: number;
  kharif_ndvi: number;
  rabi_ndvi: number;
}

export interface CropYieldRecord {
  year: number;
  crop: string;
  crop_encoded: number;
  yield_ton_ha: number;
}

export interface SoilRecord {
  sample_id: number;
  district: string;
  soil_type: string;
  soil_type_encoded: number;
  district_encoded: number;
  soil_ph: number;
  moisture_pct: number;
  soil_rainfall_mm: number;
  recommended_irrigation_liters: number;
}

export interface SoilAggregatedRecord {
  district: string;
  avg_ph: number;
  avg_moisture: number;
  avg_irrigation: number;
  dominant_soil: string;
}

export interface UnifiedDataRecord {
  year: number;
  crop: string;
  crop_encoded: number;
  season: string;
  season_encoded: number;
  yield_ton_ha: number;
  // Rainfall
  annual_rainfall_mm: number;
  avg_monthly_rainfall_mm: number;
  max_monthly_rainfall_mm: number;
  kharif_rainfall_mm: number;
  rabi_rainfall_mm: number;
  // Temperature
  avg_temp_celsius: number;
  max_temp_celsius: number;
  min_temp_celsius: number;
  kharif_avg_temp: number;
  rabi_avg_temp: number;
  // NDVI / Vegetation
  avg_ndvi: number;
  max_ndvi: number;
  min_ndvi: number;
  avg_viq: number;
  kharif_ndvi: number;
  rabi_ndvi: number;
  // Soil (national aggregates)
  national_avg_ph: number;
  national_avg_moisture: number;
  national_avg_irrigation: number;
  // Lag / rolling features
  yield_lag_1: number;
  yield_lag_2: number;
  yield_rolling_3yr: number;
  rainfall_rolling_3yr: number;
  temp_rolling_3yr: number;
  ndvi_rolling_3yr: number;
  year_norm: number;
}

// ─── Base loader ─────────────────────────────────────────────────────────────

const NEW_DATA_BASE = '/New%20Data';
const MODEL_BASE    = '/data';

// Per-file promise cache — each CSV is fetched and parsed exactly once,
// no matter how many pages request it simultaneously.
const fileCache = new Map<string, Promise<unknown[]>>();

async function loadCSVFile<T>(filename: string, base = NEW_DATA_BASE): Promise<T[]> {
  const key = `${base}/${filename}`;
  if (fileCache.has(key)) return fileCache.get(key) as Promise<T[]>;

  const promise = (async (): Promise<T[]> => {
    const response = await fetch(key, { cache: 'force-cache' });
    if (!response.ok) throw new Error(`Failed to load ${filename}: ${response.status}`);
    const csvText = await response.text();

    return new Promise((resolve, reject) => {
      Papa.parse<T>(csvText, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          const data = (results.data ?? []) as Record<string, unknown>[];
          const clean = data.filter((row) =>
            Object.values(row).some((v) => v !== null && v !== undefined && v !== '')
          );
          resolve(clean as T[]);
        },
        error: (error: Error) => reject(error),
      });
    });
  })();

  fileCache.set(key, promise as Promise<unknown[]>);
  return promise;
}

// ─── Public loaders ───────────────────────────────────────────────────────────

export async function loadRainfallData(): Promise<RainfallRecord[]> {
  return loadCSVFile<RainfallRecord>('v2_01_rainfall_monthly_clean.csv');
}

export async function loadAnnualRainfallData(): Promise<AnnualRainfallRecord[]> {
  return loadCSVFile<AnnualRainfallRecord>('v2_02_rainfall_annual_clean.csv');
}

export async function loadTemperatureData(): Promise<TemperatureRecord[]> {
  return loadCSVFile<TemperatureRecord>('v2_04_temperature_annual_clean.csv');
}

export async function loadNdviData(): Promise<NdviRecord[]> {
  return loadCSVFile<NdviRecord>('v2_06_ndvi_annual_clean.csv');
}

export async function loadCropYieldData(): Promise<CropYieldRecord[]> {
  return loadCSVFile<CropYieldRecord>('v2_09_crop_yield_clean.csv');
}

export async function loadSoilData(): Promise<SoilRecord[]> {
  return loadCSVFile<SoilRecord>('v2_07_soil_clean.csv');
}

export async function loadSoilAggregatedData(): Promise<SoilAggregatedRecord[]> {
  return loadCSVFile<SoilAggregatedRecord>('v2_08_soil_aggregated.csv');
}

export async function loadUnifiedData(): Promise<UnifiedDataRecord[]> {
  return loadCSVFile<UnifiedDataRecord>('v2_10_unified_dataset.csv');
}

// ─── Model output loaders (still in /data/) ───────────────────────────────────

export async function loadModelMetrics<T>(): Promise<T> {
  const res = await fetch(`${MODEL_BASE}/model_metrics.json`);
  if (!res.ok) throw new Error(`model_metrics.json not found`);
  return res.json() as Promise<T>;
}

// ─── Aggregation helpers ─────────────────────────────────────────────────────

export function calculateMonthlyRainfallAverage(data: RainfallRecord[]): Record<number, number> {
  const monthlyData: Record<number, number[]> = {};

  data.forEach((record) => {
    if (!monthlyData[record.month_num]) monthlyData[record.month_num] = [];
    monthlyData[record.month_num].push(record.rainfall_mm);
  });

  const averages: Record<number, number> = {};
  Object.entries(monthlyData).forEach(([month, values]) => {
    averages[parseInt(month)] = values.reduce((a, b) => a + b, 0) / values.length;
  });

  return averages;
}

export function calculateCropYieldAverage(data: CropYieldRecord[]): Record<string, number> {
  const cropData: Record<string, number[]> = {};

  data.forEach((record) => {
    if (!cropData[record.crop]) cropData[record.crop] = [];
    cropData[record.crop].push(record.yield_ton_ha);
  });

  const averages: Record<string, number> = {};
  Object.entries(cropData).forEach(([crop, values]) => {
    averages[crop] = values.reduce((a, b) => a + b, 0) / values.length;
  });

  return averages;
}
