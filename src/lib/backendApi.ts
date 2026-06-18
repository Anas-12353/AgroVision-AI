/**
 * backendApi.ts
 * Thin typed client for the AgroVision Express backend (localhost:5000).
 * All functions gracefully return null / empty data when the backend is offline.
 */

import { getApiBase } from "./api";

const BASE = getApiBase();

async function get<T>(path: string): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${BASE}${path}`, { cache: "no-store", signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function post<T>(path: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error ?? `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } catch (e) {
    throw e;
  }
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface ModelInfo {
  trained:     boolean;
  trainedAt:   string;
  modelType:   string;
  framework:   string;
  trainRows:   number;
  testRows:    number;
  epochs:      number;
  numFeatures: number;
  metrics:     { rmse: number; mae: number; r2: number; mape: number; accuracy: number };
  perCrop:     Record<string, { rmse: number; mae: number; r2: number; accuracy: number; testSamples: number }>;
  crops:       string[];
}

export interface PredictInput {
  crop:          string;
  year:          number;
  season:        string;
  rainfall:      number;
  temperature:   number;
  ndvi:          number;
  soil_ph:       number;
  soil_moisture: number;
  irrigation:    number;
}

export interface PredictResult {
  id:                string | null;
  crop:              string;
  year:              number;
  season:            string;
  predicted_yield:   number;
  risk_level:        "low" | "medium" | "high";
  confidence:        number;
  message:           string;
  model_rmse:        number;
  base_yield:        number;
  stress_multiplier: number;
  model:             string;
}

export interface CropEntry {
  crop:        string;
  latestYield: number;
  rmse?:       number;
  r2?:         number;
  confidence?: number;
  season:      string;
  source:      string;
}

export interface CropHistory {
  crop:    string;
  source:  string;
  metrics: { yield: number; rmse: number; r2: number; confidence: number };
  history: { year: number; actual: number; predicted: number }[];
}

export interface ClimateData {
  historicalRainfall: { year: number; rainfall: number }[];
  averageRainfall:    number;
  scenarios: {
    baseline: { label: string; temp: string; rain: string; impact: string; riskLevel: string };
    rcp45:    { label: string; temp: string; rain: string; impact: string; riskLevel: string };
    rcp85:    { label: string; temp: string; rain: string; impact: string; riskLevel: string };
  };
  projectionYears: { year: string; Baseline: number; Moderate: number; Severe: number }[];
  cropImpacts:     { crop: string; baseline: number; rcp45: number; rcp85: number }[];
}

export interface HealthStatus {
  status:    string;
  server:    string;
  database:  string;
  uptime:    string;
  timestamp: string;
}

// ── API calls ────────────────────────────────────────────────────────────────

export const backendApi = {
  /** Check backend health */
  health: () => get<HealthStatus>("/api/health"),

  /** Full model metadata + per-crop metrics */
  getModel: () => get<ModelInfo>("/api/model"),

  /** Run CNN-LSTM prediction for given inputs */
  predict: (input: PredictInput) => post<PredictResult>("/api/predict", input),

  /** All crops with latest CNN-LSTM yield */
  getCrops: () => get<{ count: number; crops: CropEntry[] }>("/api/crops"),

  /** Yield history for one crop */
  getCropHistory: (cropName: string) => get<CropHistory>(`/api/crops/${encodeURIComponent(cropName)}/history`),

  /** Climate scenario data (baseline / RCP4.5 / RCP8.5) */
  getClimate: () => get<ClimateData>("/api/climate"),

  /** Soil national summary */
  getSoil: () => get<unknown>("/api/soil"),

  /** NDVI per-province data */
  getNdvi:  () => get<unknown>("/api/ndvi"),

  /** Saved prediction reports */
  getReports: (params?: { limit?: number; crop?: string; risk?: string }) => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.crop)  qs.set("crop",  params.crop);
    if (params?.risk)  qs.set("risk",  params.risk);
    const q = qs.toString();
    return get<unknown>(`/api/reports${q ? `?${q}` : ""}`);
  },

  /** Reload model outputs after retraining */
  reloadModel: () => post<{ message: string }>("/api/model/reload", {}),
};
