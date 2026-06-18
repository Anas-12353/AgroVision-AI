const express    = require("express");
const router     = express.Router();
const mongoose   = require("mongoose");
const Prediction = require("../models/Prediction");

function dbReady() {
  return mongoose.connection.readyState === 1;
}

// GET /api/reports  — all saved prediction reports, newest first
router.get("/", async (req, res) => {
  if (!dbReady()) {
    return res.json({ total: 0, returned: 0, skip: 0, riskSummary: { low: 0, medium: 0, high: 0 }, reports: [], dbOffline: true });
  }
  try {
    const limit  = Math.min(parseInt(req.query.limit  ?? "100", 10), 500);
    const skip   = parseInt(req.query.skip ?? "0", 10);
    const crop   = req.query.crop;
    const risk   = req.query.risk;

    const filter = {};
    if (crop) filter.crop = { $regex: new RegExp(`^${crop}$`, "i") };
    if (risk) filter.risk_level = risk;

    const [reports, total] = await Promise.all([
      Prediction.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-__v")
        .lean(),
      Prediction.countDocuments(filter),
    ]);

    const riskCounts = { low: 0, medium: 0, high: 0 };
    reports.forEach((r) => { if (r.risk_level in riskCounts) riskCounts[r.risk_level]++; });

    return res.json({ total, returned: reports.length, skip, riskSummary: riskCounts, reports });
  } catch (err) {
    console.error("Reports error:", err.message);
    return res.json({ total: 0, returned: 0, skip: 0, riskSummary: { low: 0, medium: 0, high: 0 }, reports: [], dbOffline: true });
  }
});

// DELETE /api/reports/:id  — delete a single prediction record
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Prediction.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Report not found" });
    return res.json({ message: "Report deleted", id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: "Delete failed", details: err.message });
  }
});

module.exports = router;
