const mongoose = require("mongoose");

const cropYieldSchema = new mongoose.Schema(
  {
    crop:         { type: String, required: true, trim: true },
    year:         { type: Number, required: true },
    yield_ton_ha: { type: Number, required: true },
    season:       { type: String, required: true, enum: ["Kharif", "Rabi", "Annual"] },
    province:     { type: String, default: "National" },
    source:       { type: String, default: "CSV" },
  },
  { timestamps: true }
);

cropYieldSchema.index({ crop: 1, year: 1 }, { unique: true });

module.exports = mongoose.model("CropYield", cropYieldSchema);
