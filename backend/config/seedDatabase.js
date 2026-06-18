/**
 * AgroVision AI — MongoDB Database Seed Script
 * ─────────────────────────────────────────────
 * Usage:  node backend/config/seedDatabase.js
 *
 * Creates and seeds:
 *   predictions  — empty collection (ready for live predictions)
 *   cropyields   — Pakistan crop data 2015-2020 (5 crops)
 *   soildata     — 8 district soil records
 *   ndvidata     — 5 province NDVI values (Landsat 8-9)
 *   climatedata  — 3 IPCC scenario records
 */

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/agrovision";

// ── Schema definitions ───────────────────────────────────────────────────────

const cropYieldSchema = new mongoose.Schema({
  crop: String, year: Number, yield_ton_ha: Number,
  season: String, province: { type: String, default: "National" },
  source: { type: String, default: "Pakistan Agriculture Statistics" },
}, { timestamps: true });

const soilDataSchema = new mongoose.Schema({
  district: String, province: String, soil_type: String,
  ph: Number, moisture: Number, irrigation: Number,
  organic_matter: Number, salinity_risk: String,
}, { timestamps: true });

const ndviDataSchema = new mongoose.Schema({
  province: String, ndvi_avg: Number, ndvi_kharif: Number,
  ndvi_rabi: Number, status: String, trend: String,
  satellite: { type: String, default: "Landsat 8-9" },
  data_year: { type: Number, default: 2016 },
}, { timestamps: true });

const climateDataSchema = new mongoose.Schema({
  scenario: String, label: String,
  temp_celsius: Number, rainfall_mm: Number,
  yield_impact_pct: Number, risk_level: String,
  description: String, rcp_code: String,
}, { timestamps: true });

const CropYield   = mongoose.model("CropYield",   cropYieldSchema);
const SoilData    = mongoose.model("SoilData",    soilDataSchema);
const NdviData    = mongoose.model("NdviData",    ndviDataSchema);
const ClimateData = mongoose.model("ClimateData", climateDataSchema);

// ── Seed data ────────────────────────────────────────────────────────────────

const CROP_YIELDS = [
  // Wheat (Rabi) — national average ton/ha
  { crop: "Wheat",   year: 2015, yield_ton_ha: 2.726, season: "Rabi"   },
  { crop: "Wheat",   year: 2016, yield_ton_ha: 2.779, season: "Rabi"   },
  { crop: "Wheat",   year: 2017, yield_ton_ha: 2.973, season: "Rabi"   },
  { crop: "Wheat",   year: 2018, yield_ton_ha: 2.850, season: "Rabi"   },
  { crop: "Wheat",   year: 2019, yield_ton_ha: 2.806, season: "Rabi"   },
  { crop: "Wheat",   year: 2020, yield_ton_ha: 2.868, season: "Rabi"   },

  // Rice (Kharif)
  { crop: "Rice",    year: 2015, yield_ton_ha: 3.724, season: "Kharif" },
  { crop: "Rice",    year: 2016, yield_ton_ha: 3.772, season: "Kharif" },
  { crop: "Rice",    year: 2017, yield_ton_ha: 3.853, season: "Kharif" },
  { crop: "Rice",    year: 2018, yield_ton_ha: 3.843, season: "Kharif" },
  { crop: "Rice",    year: 2019, yield_ton_ha: 3.665, season: "Kharif" },
  { crop: "Rice",    year: 2020, yield_ton_ha: 3.786, season: "Kharif" },

  // Maize (Kharif)
  { crop: "Maize",   year: 2015, yield_ton_ha: 4.425, season: "Kharif" },
  { crop: "Maize",   year: 2016, yield_ton_ha: 4.549, season: "Kharif" },
  { crop: "Maize",   year: 2017, yield_ton_ha: 4.718, season: "Kharif" },
  { crop: "Maize",   year: 2018, yield_ton_ha: 4.968, season: "Kharif" },
  { crop: "Maize",   year: 2019, yield_ton_ha: 5.614, season: "Kharif" },
  { crop: "Maize",   year: 2020, yield_ton_ha: 6.305, season: "Kharif" },

  // Cotton (Kharif)
  { crop: "Cotton",  year: 2015, yield_ton_ha: 1.679, season: "Kharif" },
  { crop: "Cotton",  year: 2016, yield_ton_ha: 2.104, season: "Kharif" },
  { crop: "Cotton",  year: 2017, yield_ton_ha: 2.168, season: "Kharif" },
  { crop: "Cotton",  year: 2018, yield_ton_ha: 2.035, season: "Kharif" },
  { crop: "Cotton",  year: 2019, yield_ton_ha: 1.780, season: "Kharif" },
  { crop: "Cotton",  year: 2020, yield_ton_ha: 1.662, season: "Kharif" },

  // Potatoes (Rabi)
  { crop: "Potatoes", year: 2015, yield_ton_ha: 23.444, season: "Rabi"  },
  { crop: "Potatoes", year: 2016, yield_ton_ha: 22.435, season: "Rabi"  },
  { crop: "Potatoes", year: 2017, yield_ton_ha: 21.450, season: "Rabi"  },
  { crop: "Potatoes", year: 2018, yield_ton_ha: 23.670, season: "Rabi"  },
  { crop: "Potatoes", year: 2019, yield_ton_ha: 24.887, season: "Rabi"  },
  { crop: "Potatoes", year: 2020, yield_ton_ha: 24.561, season: "Rabi"  },
];

const SOIL_DATA = [
  { district: "Lahore",      province: "Punjab",      soil_type: "Loam",       ph: 7.4, moisture: 42.1, irrigation: 78.0, organic_matter: 1.2, salinity_risk: "Low"    },
  { district: "Faisalabad",  province: "Punjab",      soil_type: "Sandy Loam", ph: 7.6, moisture: 38.5, irrigation: 74.5, organic_matter: 0.9, salinity_risk: "Low"    },
  { district: "Multan",      province: "Punjab",      soil_type: "Clay Loam",  ph: 7.8, moisture: 36.2, irrigation: 71.0, organic_matter: 0.8, salinity_risk: "Medium" },
  { district: "Hyderabad",   province: "Sindh",       soil_type: "Silty Clay", ph: 7.9, moisture: 33.8, irrigation: 69.5, organic_matter: 0.7, salinity_risk: "Medium" },
  { district: "Sukkur",      province: "Sindh",       soil_type: "Sandy Clay", ph: 8.1, moisture: 28.4, irrigation: 62.0, organic_matter: 0.5, salinity_risk: "High"   },
  { district: "Peshawar",    province: "KPK",         soil_type: "Loam",       ph: 6.8, moisture: 46.7, irrigation: 44.0, organic_matter: 1.5, salinity_risk: "Low"    },
  { district: "Quetta",      province: "Balochistan", soil_type: "Sandy",      ph: 7.7, moisture: 18.3, irrigation: 31.5, organic_matter: 0.4, salinity_risk: "Medium" },
  { district: "Turbat",      province: "Balochistan", soil_type: "Gravelly",   ph: 7.9, moisture: 14.6, irrigation: 22.0, organic_matter: 0.3, salinity_risk: "High"   },
];

const NDVI_DATA = [
  {
    province: "Punjab",      ndvi_avg: 0.42, ndvi_kharif: 0.52, ndvi_rabi: 0.32,
    status: "Moderate",      trend: "stable",   
  },
  {
    province: "Sindh",       ndvi_avg: 0.28, ndvi_kharif: 0.35, ndvi_rabi: 0.21,
    status: "Low",           trend: "declining",
  },
  {
    province: "KPK",         ndvi_avg: 0.38, ndvi_kharif: 0.48, ndvi_rabi: 0.28,
    status: "Moderate",      trend: "stable",   
  },
  {
    province: "Balochistan", ndvi_avg: 0.14, ndvi_kharif: 0.18, ndvi_rabi: 0.10,
    status: "Very Low",      trend: "declining",
  },
  {
    province: "FATA/GB",     ndvi_avg: 0.45, ndvi_kharif: 0.58, ndvi_rabi: 0.32,
    status: "Moderate",      trend: "stable",   
  },
];

const CLIMATE_DATA = [
  {
    scenario:         "baseline",
    label:            "Baseline (Current Climate)",
    temp_celsius:     27.8,
    rainfall_mm:      342,
    yield_impact_pct: 0,
    risk_level:       "Low",
    rcp_code:         "RCP-0",
    description:      "Current climate conditions. Yields stable under historical averages. No adaptation urgency.",
  },
  {
    scenario:         "moderate",
    label:            "+1.5°C Warming (RCP 4.5)",
    temp_celsius:     29.3,
    rainfall_mm:      308,
    yield_impact_pct: -11,
    risk_level:       "Medium",
    rcp_code:         "RCP-4.5",
    description:      "Moderate warming scenario. Average 11% yield reduction. Heat-tolerant varieties and improved irrigation recommended.",
  },
  {
    scenario:         "severe",
    label:            "+3.3°C Warming (RCP 8.5)",
    temp_celsius:     31.1,
    rainfall_mm:      267,
    yield_impact_pct: -24,
    risk_level:       "High",
    rcp_code:         "RCP-8.5",
    description:      "Severe warming scenario. Up to 24% yield loss. Structural interventions required: large-scale irrigation upgrades, crop diversification, climate-resilient seed programs.",
  },
];

// ── Seed function ────────────────────────────────────────────────────────────

async function seed(Model, data, collectionName) {
  const existing = await Model.countDocuments();
  if (existing > 0) {
    console.log(`  ⏭  ${collectionName}: ${existing} records already exist — skipping`);
    return existing;
  }
  const inserted = await Model.insertMany(data);
  console.log(`  ✅ ${collectionName}: inserted ${inserted.length} records`);
  return inserted.length;
}

async function ensureEmptyCollection(name) {
  const collections = await mongoose.connection.db.listCollections({ name }).toArray();
  if (collections.length === 0) {
    await mongoose.connection.db.createCollection(name);
    console.log(`  ✅ predictions: empty collection created`);
  } else {
    console.log(`  ⏭  predictions: collection already exists`);
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log("=".repeat(60));
  console.log("  AgroVision AI — MongoDB Database Seed");
  console.log("=".repeat(60));
  console.log(`\n  Connecting to: ${MONGO_URI}\n`);

  try {
    await mongoose.connect(MONGO_URI);
    console.log("  ✅ MongoDB connected\n");
  } catch (err) {
    console.error("  ❌ MongoDB connection failed:", err.message);
    console.error("\n  Make sure MongoDB is running:  net start MongoDB");
    process.exit(1);
  }

  console.log("  Seeding collections...\n");

  await ensureEmptyCollection("predictions");
  await seed(CropYield,   CROP_YIELDS,   "cropyields  ");
  await seed(SoilData,    SOIL_DATA,     "soildata    ");
  await seed(NdviData,    NDVI_DATA,     "ndvidata    ");
  await seed(ClimateData, CLIMATE_DATA,  "climatedata ");

  // Summary
  const counts = await Promise.all([
    mongoose.connection.db.collection("predictions").countDocuments(),
    CropYield.countDocuments(),
    SoilData.countDocuments(),
    NdviData.countDocuments(),
    ClimateData.countDocuments(),
  ]);

  console.log("\n" + "=".repeat(60));
  console.log("  Database Summary");
  console.log("=".repeat(60));
  console.log(`  predictions  : ${counts[0]} documents`);
  console.log(`  cropyields   : ${counts[1]} documents`);
  console.log(`  soildata     : ${counts[2]} documents`);
  console.log(`  ndvidata     : ${counts[3]} documents`);
  console.log(`  climatedata  : ${counts[4]} documents`);
  console.log("\n  ✅ Seed complete!\n");

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
