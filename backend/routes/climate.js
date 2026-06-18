const express = require("express");
const router = express.Router();

// Historical annual rainfall averages (mm) — from PMD dataset
const HISTORICAL_RAINFALL = [
  { year: 2002, rainfall: 612 }, { year: 2003, rainfall: 598 }, { year: 2004, rainfall: 643 },
  { year: 2005, rainfall: 571 }, { year: 2006, rainfall: 689 }, { year: 2007, rainfall: 724 },
  { year: 2008, rainfall: 534 }, { year: 2009, rainfall: 567 }, { year: 2010, rainfall: 812 },
  { year: 2011, rainfall: 671 }, { year: 2012, rainfall: 549 }, { year: 2013, rainfall: 601 },
  { year: 2014, rainfall: 578 }, { year: 2015, rainfall: 523 }, { year: 2016, rainfall: 610 },
];

const AVG_RAINFALL = Math.round(
  HISTORICAL_RAINFALL.reduce((s, r) => s + r.rainfall, 0) / HISTORICAL_RAINFALL.length
);

// Yield projections 2017–2035 under three IPCC scenarios
function buildProjections() {
  const years = Array.from({ length: 19 }, (_, i) => 2017 + i);
  return years.map((yr) => {
    const t = yr - 2017;
    return {
      year: String(yr),
      Baseline: parseFloat((2.85 + t * 0.02).toFixed(2)),
      Moderate:  parseFloat((2.85 + t * 0.02 - t * 0.012).toFixed(2)),  // −9% trend (RCP 4.5 / +1°C)
      Severe:    parseFloat((2.85 + t * 0.02 - t * 0.030).toFixed(2)),  // −22% trend (RCP 8.5 / +2°C)
    };
  });
}

// GET /api/climate
router.get("/", (req, res) => {
  const projectionYears = buildProjections();

  res.json({
    historicalRainfall: HISTORICAL_RAINFALL,
    averageRainfall: AVG_RAINFALL,
    scenarios: {
      baseline: {
        label:  "Baseline (+0°C)",
        temp:   "26.4°C avg",
        rain:   `${AVG_RAINFALL} mm/yr`,
        impact: "0%",
        yieldImpactPct: 0,
        riskLevel: "Low",
        description: "Current climate conditions. Yields remain stable under historical averages.",
      },
      rcp45: {
        label:  "+1°C Warming (RCP 4.5)",
        temp:   "27.4°C avg",
        rain:   `${Math.round(AVG_RAINFALL * 0.94)} mm/yr`,
        impact: "−9%",
        yieldImpactPct: -9,
        riskLevel: "Medium",
        description: "Moderate warming scenario. Average 9% yield reduction across major crops. Adaptive measures recommended.",
      },
      rcp85: {
        label:  "+2°C Warming (RCP 8.5)",
        temp:   "28.4°C avg",
        rain:   `${Math.round(AVG_RAINFALL * 0.86)} mm/yr`,
        impact: "−22%",
        yieldImpactPct: -22,
        riskLevel: "High",
        description: "Severe warming scenario. Up to 22% yield loss. Immediate structural agricultural interventions needed.",
      },
    },
    projectionYears,
    cropImpacts: [
      { crop: "Wheat",     baseline: 2.8,  rcp45: 2.5,  rcp85: 2.1  },
      { crop: "Rice",      baseline: 2.2,  rcp45: 2.0,  rcp85: 1.7  },
      { crop: "Cotton",    baseline: 1.6,  rcp45: 1.4,  rcp85: 1.1  },
      { crop: "Maize",     baseline: 3.1,  rcp45: 2.8,  rcp85: 2.4  },
      { crop: "Potatoes",  baseline: 9.5,  rcp45: 8.6,  rcp85: 7.4  },
      { crop: "Tomatoes",  baseline: 8.2,  rcp45: 7.4,  rcp85: 6.4  },
      { crop: "Sunflower", baseline: 1.5,  rcp45: 1.3,  rcp85: 1.1  },
      { crop: "Pulses",    baseline: 0.8,  rcp45: 0.7,  rcp85: 0.6  },
      { crop: "Sorghum",   baseline: 1.9,  rcp45: 1.7,  rcp85: 1.5  },
    ],
  });
});

module.exports = router;
