const express = require("express");
const router = express.Router();
const { protect, adminOnly } = require("../middlewares/authMiddleware");
const {
  getSystemTelemetryAndHealth,
  flushSystemMemoryCache,
} = require("../controllers/systemTelemetryAndCacheController");
const { streamLiveMandiSseTicker } = require("../controllers/liveMandiSseStreamController");
const { exportShopAccountingCsv } = require("../controllers/csvAccountingExportController");

router.get("/telemetry", protect, adminOnly, getSystemTelemetryAndHealth);
router.post("/cache-flush", protect, adminOnly, flushSystemMemoryCache);
router.get("/live-mandi-stream", streamLiveMandiSseTicker);
router.get("/export-csv/:type", protect, exportShopAccountingCsv);

module.exports = router;
