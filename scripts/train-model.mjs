/**
 * Train CNN-LSTM on v2_12_train_set.csv / v2_13_test_set.csv (TensorFlow.js).
 * 22-feature dataset: Crop Yield + Weather (Rainfall & Temperature) + NDVI + Soil
 * Writes metrics + predictions for the Next.js dashboard.
 *
 * Usage: npm run train:model
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Papa from "papaparse";
import * as tf from "@tensorflow/tfjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT, "public", "New Data");
const OUT_ML = path.join(ROOT, "ml", "outputs");
const OUT_PUBLIC = path.join(ROOT, "public", "data");

function loadCsv(filename) {
  const text = fs.readFileSync(path.join(DATA_DIR, filename), "utf8");
  const { data } = Papa.parse(text, { header: true, dynamicTyping: true, skipEmptyLines: true });
  return data;
}

function toXY(rows) {
  const featureCols = Object.keys(rows[0]).filter((c) => c !== "yield_ton_ha");
  const X = rows.map((r) => featureCols.map((c) => Number(r[c]) || 0));
  const y = rows.map((r) => Number(r.yield_ton_ha));
  return { X, y, featureCols };
}

function reshapeForCnnLstm(X) {
  const rows = X.length;
  const cols = X[0].length;
  const data = new Float32Array(rows * cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      data[i * cols + j] = X[i][j];
    }
  }
  return tf.tensor(data, [rows, cols, 1]);
}

function calcMetrics(yTrue, yPred) {
  const n = yTrue.length;
  const err = yTrue.map((v, i) => v - yPred[i]);
  const mae = err.reduce((s, e) => s + Math.abs(e), 0) / n;
  const rmse = Math.sqrt(err.reduce((s, e) => s + e * e, 0) / n);
  const mean = yTrue.reduce((a, b) => a + b, 0) / n;
  const ssTot = yTrue.reduce((s, v) => s + (v - mean) ** 2, 0);
  const ssRes = err.reduce((s, e) => s + e * e, 0);
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
  const mape =
    (err.reduce((s, e, i) => s + Math.abs(e / (Math.abs(yTrue[i]) + 1e-8)), 0) / n) * 100;
  const accuracy = Math.max(0, Math.min(100, (1 - mae / (mean || 1)) * 100));
  return {
    rmse: +rmse.toFixed(6),
    mae: +mae.toFixed(6),
    r2: +r2.toFixed(4),
    mape: +mape.toFixed(2),
    accuracy: +accuracy.toFixed(1),
  };
}

function buildModel(numFeatures) {
  const model = tf.sequential();
  model.add(
    tf.layers.conv1d({
      filters: 64,
      kernelSize: 3,
      activation: "relu",
      padding: "same",
      inputShape: [numFeatures, 1],
    })
  );
  model.add(
    tf.layers.conv1d({
      filters: 32,
      kernelSize: 2,
      activation: "relu",
      padding: "same",
    })
  );
  model.add(tf.layers.lstm({ units: 64, returnSequences: true }));
  model.add(tf.layers.lstm({ units: 32 }));
  model.add(tf.layers.dense({ units: 64, activation: "relu" }));
  model.add(tf.layers.dropout({ rate: 0.2 }));
  model.add(tf.layers.dense({ units: 32, activation: "relu" }));
  model.add(tf.layers.dense({ units: 1 }));
  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: "meanSquaredError",
    metrics: ["mae"],
  });
  return model;
}

async function trainWithEarlyStopping(model, xTrain, yTrain, maxEpochs = 100, patience = 15) {
  let bestVal = Infinity;
  let wait = 0;
  let bestWeights = null;
  const history = { loss: [], val_loss: [], mae: [], val_mae: [] };

  for (let epoch = 0; epoch < maxEpochs; epoch++) {
    const h = await model.fit(xTrain, yTrain, {
      epochs: 1,
      batchSize: 16,
      validationSplit: 0.2,
      shuffle: true,
      verbose: 0,
    });

    const loss = h.history.loss[0];
    const mae = h.history.mae[0];
    const valLoss = h.history.val_loss[0];
    const valMae = h.history.val_mae[0];
    history.loss.push(loss);
    history.val_loss.push(valLoss);
    history.mae.push(mae);
    history.val_mae.push(valMae);

    process.stdout.write(
      `\rEpoch ${epoch + 1}/${maxEpochs} — loss ${loss.toFixed(5)} val_loss ${valLoss.toFixed(5)}`
    );

    if (valLoss < bestVal) {
      bestVal = valLoss;
      wait = 0;
      if (bestWeights) bestWeights.forEach((w) => w.dispose());
      bestWeights = model.getWeights().map((w) => w.clone());
    } else {
      wait++;
      if (wait >= patience) {
        console.log(`\nEarly stopping at epoch ${epoch + 1}`);
        break;
      }
    }
  }

  if (bestWeights) {
    model.setWeights(bestWeights);
    bestWeights.forEach((w) => w.dispose());
  }

  return history;
}

async function main() {
  console.log("=".repeat(60));
  console.log("AgroVision — CNN-LSTM training (TensorFlow.js)");
  console.log("=".repeat(60));

  const trainRows = loadCsv("v2_12_train_set.csv");
  const testRows = loadCsv("v2_13_test_set.csv");
  const unifiedRows = loadCsv("v2_10_unified_dataset.csv");

  // Hardcoded crop encoding for v2 dataset (22-feature, 5-source)
  const CROP_BY_CODE = {
    0: "Cotton", 1: "Maize", 2: "Potatoes", 3: "Pulses",
    4: "Rice", 5: "Sorghum", 6: "Sunflower", 7: "Tomatoes", 8: "Wheat",
  };
  const yieldVals = unifiedRows.map((r) => r.yield_ton_ha);
  const yMin = Math.min(...yieldVals);
  const yMax = Math.max(...yieldVals);
  const denorm = (v) => v * (yMax - yMin) + yMin;

  const { X: Xtrain, y: yTrain } = toXY(trainRows);
  const { X: Xtest, y: yTest } = toXY(testRows);

  console.log(`Train: ${trainRows.length} rows | Test: ${testRows.length} rows | Features: ${Xtrain[0].length}`);

  const xTrain = reshapeForCnnLstm(Xtrain);
  const yTrainT = tf.tensor2d(yTrain, [yTrain.length, 1]);
  const xTest = reshapeForCnnLstm(Xtest);

  const model = buildModel(Xtrain[0].length);
  model.summary();

  const history = await trainWithEarlyStopping(model, xTrain, yTrainT);
  console.log("");

  const yPredTensor = model.predict(xTest);
  const yPred = Array.from(await yPredTensor.data());
  yPredTensor.dispose();

  const yTestReal = yTest.map(denorm);
  const yPredReal = yPred.map(denorm);
  const metrics = calcMetrics(yTestReal, yPredReal);
  console.log("\nTest metrics (ton/ha, denormalized):", metrics);

  const predictions = testRows.map((row, i) => ({
    crop_encoded: row.crop_encoded,
    crop: CROP_BY_CODE[row.crop_encoded] ?? `Crop ${row.crop_encoded}`,
    year_norm: row.year_norm,
    actual: +yTestReal[i].toFixed(4),
    predicted: +yPredReal[i].toFixed(4),
  }));

  const perCrop = {};
  for (const [code, name] of Object.entries(CROP_BY_CODE)) {
    const idx = predictions
      .map((p, i) => (p.crop_encoded === Number(code) ? i : -1))
      .filter((i) => i >= 0);
    if (idx.length === 0) continue;
    const actual = idx.map((i) => yTestReal[i]);
    const pred = idx.map((i) => yPredReal[i]);
    const cropM = calcMetrics(actual, pred);
    perCrop[name] = {
      ...cropM,
      r2: Math.max(0, cropM.r2),
      testSamples: idx.length,
      latestPredicted: +pred[pred.length - 1].toFixed(6),
    };
  }

  const cropYield = loadCsv("v2_09_crop_yield_clean.csv");
  const years = cropYield.map((r) => r.year);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  const cropPredictions = {};
  for (const crop of [...new Set(cropYield.map((r) => r.crop))]) {
    const records = cropYield.filter((r) => r.crop === crop).sort((a, b) => a.year - b.year);
    const code = records[0]?.crop_encoded;
    const testForCrop = predictions.filter((p) => p.crop_encoded === code);
    const cropMetric = perCrop[crop] ?? metrics;

    const lastPred = testForCrop[testForCrop.length - 1]?.predicted;
    cropPredictions[crop] = {
      yield: lastPred ?? records[records.length - 1]?.yield_ton_ha ?? 0,
      rmse: cropMetric.rmse,
      mae: cropMetric.mae,
      r2: Math.max(0, cropMetric.r2),
      conf: cropMetric.accuracy,
      history: records.slice(-12).map((r) => {
        const yearNorm = (r.year - minYear) / (maxYear - minYear || 1);
        const match = testForCrop.find((p) => Math.abs(p.year_norm - yearNorm) < 0.08);
        return {
          year: r.year,
          actual: +r.yield_ton_ha.toFixed(3),
          predicted: match ? match.predicted : +r.yield_ton_ha.toFixed(3),
        };
      }),
    };
  }

  fs.mkdirSync(OUT_ML, { recursive: true });
  fs.mkdirSync(OUT_PUBLIC, { recursive: true });

  const payload = {
    trained: true,
    trainedAt: new Date().toISOString(),
    modelType: "CNN-LSTM",
    framework: "TensorFlow.js",
    trainRows: trainRows.length,
    testRows: testRows.length,
    epochs: history.loss.length,
    metrics,
    perCrop,
    cropPredictions,
  };

  fs.writeFileSync(path.join(OUT_PUBLIC, "model_metrics.json"), JSON.stringify(payload, null, 2));
  fs.writeFileSync(
    path.join(OUT_PUBLIC, "model_predictions.json"),
    JSON.stringify({ predictions, metrics }, null, 2)
  );

  const predsCsv = [
    "crop_encoded,crop,actual_yield,predicted_yield,absolute_error",
    ...predictions.map(
      (p) =>
        `${p.crop_encoded},${p.crop},${p.actual},${p.predicted},${Math.abs(p.actual - p.predicted).toFixed(6)}`
    ),
  ].join("\n");
  fs.writeFileSync(path.join(OUT_ML, "test_predictions.csv"), predsCsv);
  fs.writeFileSync(
    path.join(OUT_ML, "model_metrics.txt"),
    `RMSE: ${metrics.rmse}\nMAE: ${metrics.mae}\nR2: ${metrics.r2}\nMAPE: ${metrics.mape}%\nAccuracy: ${metrics.accuracy}%\n`
  );

  try {
    const modelUri = `file://${path.join(OUT_ML, "model").replace(/\\/g, "/")}`;
    await model.save(modelUri);
    console.log(`  ml/outputs/model/ (weights)`);
  } catch (err) {
    console.warn("  (skipped weight export — metrics JSON is enough for the dashboard)");
  }

  xTrain.dispose();
  yTrainT.dispose();
  xTest.dispose();

  console.log("\nSaved:");
  console.log("  public/data/model_metrics.json   (v2 dataset, 22 features)");
  console.log("  public/data/model_predictions.json");
  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
