const express = require("express");
const router = express.Router();
const SoilData = require("../models/SoilData");

// Static national soil summary derived from NARC/FAO records
const NATIONAL_SUMMARY = {
  avg_ph:         7.2,
  avg_moisture:   38.4,
  avg_irrigation: 61.2,
  dominant_type:  "Loam",
  provinces: [
    { province: "Punjab",       avg_ph: 7.4, avg_moisture: 40.1, avg_irrigation: 72.0 },
    { province: "Sindh",        avg_ph: 7.8, avg_moisture: 32.5, avg_irrigation: 68.5 },
    { province: "KPK",          avg_ph: 6.8, avg_moisture: 45.2, avg_irrigation: 42.3 },
    { province: "Balochistan",  avg_ph: 7.6, avg_moisture: 22.8, avg_irrigation: 35.1 },
  ],
  phInterpretation: {
    "< 6.0":    "Acidic — may need liming",
    "6.0–7.5":  "Optimal for most crops",
    "7.5–8.5":  "Slightly alkaline — monitor micronutrients",
    "> 8.5":    "Highly alkaline — crop stress risk",
  },
};

// GET /api/soil
router.get("/", async (req, res) => {
  try {
    // Try to return stored records; fall back to static summary
    const dbRecords = await SoilData.find().sort({ district: 1 }).select("-__v").lean();

    return res.json({
      national: NATIONAL_SUMMARY,
      records: dbRecords.length > 0 ? dbRecords : [],
      source: dbRecords.length > 0 ? "database" : "static",
    });
  } catch (err) {
    console.error("Soil error:", err);
    return res.status(500).json({ error: "Failed to fetch soil data", details: err.message });
  }
});

module.exports = router;
