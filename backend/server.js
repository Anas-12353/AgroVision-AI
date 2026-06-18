require("dotenv").config();
const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──────────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:3001",
  "https://agrovision-ai.vercel.app",
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, server-to-server)
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    // Allow all Vercel preview/production deployments
    if (/^https:\/\/.*\.vercel\.app$/.test(origin)) return callback(null, true);
    callback(new Error(`CORS blocked: ${origin}`));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── MongoDB connection ──────────────────────────────────────────────────────
// bufferCommands: false → Mongoose throws immediately when DB is offline
// instead of buffering operations for 10 s. This keeps API responses fast.
mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/agrovision", { bufferCommands: false })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
    console.warn("⚠️  Server will run without database — predictions will not be persisted.");
  });

// ── Boot: pre-load model outputs ────────────────────────────────────────────
const modelService = require("./services/modelService");
modelService.loadMetrics();

// ── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/auth",    require("./routes/authRoutes"));
app.use("/api/health",  require("./routes/health"));
app.use("/api/model",   require("./routes/model"));
app.use("/api/predict", require("./routes/predict"));
app.use("/api/crops",   require("./routes/crops"));
app.use("/api/climate", require("./routes/climate"));
app.use("/api/soil",    require("./routes/soil"));
app.use("/api/ndvi",    require("./routes/ndvi"));
app.use("/api/reports", require("./routes/reports"));
app.use("/api/chat",   require("./routes/chat"));

// ── Root ────────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    name:    "AgroVision AI API",
    version: "1.0.0",
    status:  "running",
    endpoints: [
      "GET  /api/health",
      "GET  /api/model",
      "GET  /api/model/predictions",
      "GET  /api/model/crops",
      "POST /api/model/reload",
      "POST /api/predict",
      "GET  /api/crops",
      "GET  /api/crops/:cropName/history",
      "GET  /api/climate",
      "GET  /api/soil",
      "GET  /api/ndvi",
      "GET  /api/reports",
    ],
  });
});

// ── 404 handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: "Route not found", path: req.originalUrl });
});

// ── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error", details: err.message });
});

// ── Start ────────────────────────────────────────────────────────────────────
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 AgroVision AI Backend running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`   Endpoints: /api/health`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Port ${PORT} is already in use.`);
    console.error(`   Run this to free it:  npx kill-port ${PORT}`);
    process.exit(1);
  } else {
    throw err;
  }
});
