const mongoose = require("mongoose");
const { getCacheStats, flushAllCache } = require("../config/memoryCache");
const { getApmMetricsSnapshot } = require("../middlewares/apmTelemetryMiddleware");
const { getIO } = require("../config/socket");
const handleError = require("../utils/handleError");

exports.getSystemTelemetryAndHealth = async (req, res) => {
  try {
    const mem = process.memoryUsage();
    const io = getIO();
    const activeSocketClients = io && io.engine ? io.engine.clientsCount || 0 : 0;

    res.status(200).json({
      success: true,
      systemArchitecture: "StockGo 2026 Enterprise Node.js + Socket.io + Gzip + LRU Cache Engine",
      databaseHealth: {
        connected: mongoose.connection.readyState === 1,
        readyStateCode: mongoose.connection.readyState,
        host: mongoose.connection.host || "Atlas_Cluster",
      },
      realtimeWebSockets: {
        socketIoActive: Boolean(io),
        connectedLiveClientsCount: activeSocketClients,
      },
      inMemoryLruCache: getCacheStats(),
      apmPerformanceMetrics: getApmMetricsSnapshot(),
      serverResourceUsage: {
        uptimeSeconds: Math.round(process.uptime()),
        heapUsedMB: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
        rssMemoryMB: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
        nodeVersion: process.version,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.flushSystemMemoryCache = async (req, res) => {
  try {
    flushAllCache();
    res.status(200).json({
      success: true,
      message: "In-Memory LRU Cache mukammal flush (clear) kar diya gaya!",
      cacheStats: getCacheStats(),
    });
  } catch (error) {
    handleError(res, error);
  }
};

