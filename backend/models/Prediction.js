const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
  {
    crop:            { type: String, required: true, trim: true },
    year:            { type: Number, required: true },
    season:          { type: String, required: true, enum: ["Kharif", "Rabi", "Annual"] },
    rainfall:        { type: Number, required: true },
    temperature:     { type: Number, required: true },
    ndvi:            { type: Number, required: true, min: -1, max: 1 },
    soil_ph:         { type: Number, required: true },
    soil_moisture:   { type: Number, required: true },
    irrigation:      { type: Number, required: true },
    predicted_yield: { type: Number, required: true },
    risk_level:      { type: String, required: true, enum: ["low", "medium", "high"] },
    confidence:      { type: Number, required: true, min: 0, max: 100 },
    message:         { type: String, default: "" },
  },
  { timestamps: true }
);

predictionSchema.index({ crop: 1, year: -1 });

module.exports = mongoose.model("Prediction", predictionSchema);
