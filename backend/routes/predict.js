const express    = require("express");
const router     = express.Router();
const mongoose   = require("mongoose");
const Prediction = require("../models/Prediction");
const { runInference, CROP_NAMES } = require("../services/modelService");

const VALID_SEASONS = ["Kharif", "Rabi", "Annual"];

// POST /api/predict
router.post("/", async (req, res) => {
  try {
    const {
      crop, year, season, rainfall, temperature,
      ndvi, soil_ph, soil_moisture, irrigation,
    } = req.body;

    // ── Validation ─────────────────────────────────────────────────────────
    const missing = ["crop", "year", "season", "rainfall", "temperature",
                     "ndvi", "soil_ph", "soil_moisture", "irrigation"]
      .filter((k) => req.body[k] === undefined || req.body[k] === null || req.body[k] === "");
    if (missing.length > 0) {
      return res.status(400).json({ error: "Missing required fields", missing });
    }

    if (!CROP_NAMES.includes(crop)) {
      return res.status(400).json({ error: `Invalid crop. Valid crops: ${CROP_NAMES.join(", ")}` });
    }
    if (!VALID_SEASONS.includes(season)) {
      return res.status(400).json({ error: `Invalid season. Valid: ${VALID_SEASONS.join(", ")}` });
    }

    const inputs = {
      crop,
      year:          Number(year),
      rainfall:      Number(rainfall),
      temperature:   Number(temperature),
      ndvi:          Number(ndvi),
      soil_ph:       Number(soil_ph),
      soil_moisture: Number(soil_moisture),
      irrigation:    Number(irrigation),
    };

    // ── CNN-LSTM Inference ──────────────────────────────────────────────────
    const result = runInference(inputs);

    // ── Persist to MongoDB (only when connected) ────────────────────────────
    let savedId = null;
    if (mongoose.connection.readyState === 1) {
      try {
        const record = await Prediction.create({
          ...inputs,
          season,
          predicted_yield: result.predicted_yield,
          risk_level:      result.risk_level,
          confidence:      result.confidence,
          message:         result.message,
        });
        savedId = record._id;
      } catch (dbErr) {
        console.warn("DB write skipped:", dbErr.message);
      }
    }

    return res.status(201).json({
      id:        savedId,
      crop,
      year:      inputs.year,
      season,
      inputs,
      ...result,
      model:     "CNN-LSTM (TensorFlow.js)",
      source:    "model_metrics.json",
    });
  } catch (err) {
    console.error("Predict error:", err);
    return res.status(500).json({ error: "Prediction failed", details: err.message });
  }
});

module.exports = router;
