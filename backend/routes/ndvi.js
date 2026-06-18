const express = require("express");
const router = express.Router();

// NDVI values per province — derived from Landsat 8-9 satellite composites
const NDVI_DATA = [
  {
    province:    "Punjab",
    avg_ndvi:    0.58,
    kharif_ndvi: 0.67,
    rabi_ndvi:   0.49,
    status:      "Healthy",
    trend:       "stable",
    lastUpdated: "2016",
  },
  {
    province:    "Sindh",
    avg_ndvi:    0.44,
    kharif_ndvi: 0.51,
    rabi_ndvi:   0.37,
    status:      "Moderate",
    trend:       "declining",
    lastUpdated: "2016",
  },
  {
    province:    "KPK",
    avg_ndvi:    0.62,
    kharif_ndvi: 0.71,
    rabi_ndvi:   0.53,
    status:      "Healthy",
    trend:       "stable",
    lastUpdated: "2016",
  },
  {
    province:    "Balochistan",
    avg_ndvi:    0.28,
    kharif_ndvi: 0.34,
    rabi_ndvi:   0.22,
    status:      "Stressed",
    trend:       "declining",
    lastUpdated: "2016",
  },
];

// GET /api/ndvi
router.get("/", (req, res) => {
  const national_avg = parseFloat(
    (NDVI_DATA.reduce((s, d) => s + d.avg_ndvi, 0) / NDVI_DATA.length).toFixed(3)
  );

  res.json({
    source:      "Landsat 8-9",
    dataRange:   "2002–2016",
    national_avg,
    ndviScale: {
      "0.0–0.2": "Bare soil / very sparse vegetation",
      "0.2–0.4": "Low vegetation / drought stress",
      "0.4–0.6": "Moderate vegetation health",
      "0.6–1.0": "Dense healthy vegetation",
    },
    provinces: NDVI_DATA,
  });
});

module.exports = router;
