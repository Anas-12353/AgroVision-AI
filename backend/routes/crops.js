const express    = require("express");
const router     = express.Router();
const CropYield  = require("../models/CropYield");
const { getCropPredictions, getPerCropMetrics, CROP_NAMES } = require("../services/modelService");

// GET /api/crops — all crops with latest CNN-LSTM predicted yield + metrics
router.get("/", async (req, res) => {
  try {
    const cropPreds  = getCropPredictions();
    const perCrop    = getPerCropMetrics();
    const modelBased = Object.keys(cropPreds).length > 0;

    let crops;

    if (modelBased) {
      // Primary: serve directly from trained CNN-LSTM model outputs
      crops = Object.entries(cropPreds).map(([name, data]) => ({
        crop:        name,
        latestYield: data.yield,
        rmse:        data.rmse,
        mae:         data.mae,
        r2:          data.r2,
        confidence:  data.conf,
        season:      guessSeason(name),
        source:      "CNN-LSTM model",
        metrics:     perCrop[name] ?? null,
      }));
    } else {
      // Fallback: MongoDB aggregate
      const dbCrops = await CropYield.aggregate([
        { $sort: { year: -1 } },
        { $group: {
            _id: "$crop",
            latestYear:  { $first: "$year" },
            latestYield: { $first: "$yield_ton_ha" },
            season:      { $first: "$season" },
          },
        },
        { $project: { _id: 0, crop: "$_id", latestYear: 1, latestYield: 1, season: 1 } },
        { $sort: { crop: 1 } },
      ]);
      crops = dbCrops.length > 0 ? dbCrops : FALLBACK_CROPS;
    }

    return res.json({ count: crops.length, source: modelBased ? "CNN-LSTM" : "database", crops });
  } catch (err) {
    console.error("Crops error:", err);
    return res.status(500).json({ error: "Failed to fetch crops", details: err.message });
  }
});

// GET /api/crops/:cropName/history — full yield history from CNN-LSTM model
router.get("/:cropName/history", async (req, res) => {
  try {
    const cropName  = req.params.cropName;
    const cropPreds = getCropPredictions();

    // Primary: CNN-LSTM model history
    if (cropPreds[cropName]) {
      return res.json({
        crop:   cropName,
        source: "CNN-LSTM model",
        count:  cropPreds[cropName].history.length,
        metrics: {
          yield:      cropPreds[cropName].yield,
          rmse:       cropPreds[cropName].rmse,
          mae:        cropPreds[cropName].mae,
          r2:         cropPreds[cropName].r2,
          confidence: cropPreds[cropName].conf,
        },
        history: cropPreds[cropName].history,
      });
    }

    // Fallback: MongoDB
    const history = await CropYield.find({ crop: cropName })
      .sort({ year: 1 }).select("-__v -createdAt -updatedAt").lean();

    if (history.length === 0) {
      return res.status(404).json({ error: `No data found for crop: ${cropName}`, available: CROP_NAMES });
    }

    return res.json({ crop: cropName, source: "database", count: history.length, history });
  } catch (err) {
    console.error("Crop history error:", err);
    return res.status(500).json({ error: "Failed to fetch crop history", details: err.message });
  }
});

function guessSeason(crop) {
  const kharif = ["Cotton", "Rice", "Maize", "Sunflower", "Sorghum"];
  return kharif.includes(crop) ? "Kharif" : "Rabi";
}

const FALLBACK_CROPS = [
  { crop: "Wheat",     latestYield: 2.84, season: "Rabi"   },
  { crop: "Rice",      latestYield: 2.30, season: "Kharif" },
  { crop: "Cotton",    latestYield: 1.62, season: "Kharif" },
  { crop: "Maize",     latestYield: 3.15, season: "Kharif" },
  { crop: "Potatoes",  latestYield: 9.60, season: "Rabi"   },
  { crop: "Tomatoes",  latestYield: 8.10, season: "Annual" },
  { crop: "Sunflower", latestYield: 1.52, season: "Kharif" },
  { crop: "Pulses",    latestYield: 0.83, season: "Rabi"   },
  { crop: "Sorghum",   latestYield: 1.92, season: "Kharif" },
];

module.exports = router;
