const express = require("express");
const router  = express.Router();
const {
  getModelInfo, getPerCropMetrics, getCropPredictions,
  getRawPredictions, clearCache, CROP_NAMES,
} = require("../services/modelService");

// GET /api/model — full model metadata
router.get("/", (req, res) => {
  const info = getModelInfo();
  if (!info) {
    return res.status(503).json({
      error:   "Model not trained yet",
      message: "Run `npm run train:model` from the project root to train the CNN-LSTM model.",
    });
  }
  return res.json({
    ...info,
    crops:       CROP_NAMES,
    perCrop:     getPerCropMetrics(),
  });
});

// GET /api/model/predictions — raw test-set predictions
router.get("/predictions", (req, res) => {
  const preds = getRawPredictions();
  return res.json({ count: preds.length, predictions: preds });
});

// GET /api/model/crops — crop-level predicted yield summary
router.get("/crops", (req, res) => {
  const cp = getCropPredictions();
  return res.json({
    count:  Object.keys(cp).length,
    crops:  Object.entries(cp).map(([name, d]) => ({
      crop:       name,
      yield:      d.yield,
      rmse:       d.rmse,
      r2:         d.r2,
      confidence: d.conf,
      historyLen: d.history?.length ?? 0,
    })),
  });
});

// POST /api/model/reload — reload model outputs from disk (call after retraining)
router.post("/reload", (req, res) => {
  clearCache();
  const info = getModelInfo();
  if (!info) {
    return res.status(503).json({ error: "Model outputs not found after reload" });
  }
  return res.json({ message: "Model reloaded successfully", model: info });
});

module.exports = router;
