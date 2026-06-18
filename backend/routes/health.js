const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

// GET /api/health
router.get("/", (req, res) => {
  const dbState = ["disconnected", "connected", "connecting", "disconnecting"];
  const dbStatus = dbState[mongoose.connection.readyState] ?? "unknown";

  res.json({
    status: "ok",
    server: "AgroVision AI Backend",
    version: "1.0.0",
    database: dbStatus,
    uptime: `${Math.floor(process.uptime())}s`,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
