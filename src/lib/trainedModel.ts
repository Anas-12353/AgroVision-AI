/**
 * Loads CNN-LSTM metrics and predictions exported by `npm run train:model`.
 */

export interface TrainedModelMetrics {
  rmse: number;
  mae: number;
  r2: number;
  mape: number;
  accuracy: number;
}

export interface TrainedModelPayload {
  trained: boolean;
  trainedAt: string;
  modelType: string;
  framework: string;
  trainRows: number;
  testRows: number;
  epochs: number;
  numFeatures?: number;
  datasetVersion?: string;
  metrics: TrainedModelMetrics;
  perCrop?: Record<string, TrainedModelMetrics & { testSamples?: number; latestPredicted?: number }>;
  cropPredictions?: Record<
    string,
    {
      yield: number;
      rmse: number;
      mae: number;
      r2: number;
      conf: number;
      history: { year: number; actual: number; predicted: number }[];
    }
  >;
}

let cached: TrainedModelPayload | null | undefined;

export async function loadTrainedModel(): Promise<TrainedModelPayload | null> {
  if (cached !== undefined) return cached;
  try {
    const res = await fetch("/data/model_metrics.json");
    if (!res.ok) {
      cached = null;
      return null;
    }
    const data = (await res.json()) as TrainedModelPayload;
    cached = data.trained ? data : null;
    return cached;
  } catch {
    cached = null;
    return null;
  }
}

export function clearTrainedModelCache() {
  cached = undefined;
}
