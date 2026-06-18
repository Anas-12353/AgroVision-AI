const mongoose = require("mongoose");

const soilDataSchema = new mongoose.Schema(
  {
    district:   { type: String, required: true, trim: true },
    soil_type:  { type: String, default: "Loam" },
    ph:         { type: Number, required: true, min: 0, max: 14 },
    moisture:   { type: Number, required: true },
    irrigation: { type: Number, default: 0 },
    year:       { type: Number, default: null },
    province:   { type: String, default: "Punjab" },
  },
  { timestamps: true }
);

soilDataSchema.index({ district: 1 });

module.exports = mongoose.model("SoilData", soilDataSchema);
