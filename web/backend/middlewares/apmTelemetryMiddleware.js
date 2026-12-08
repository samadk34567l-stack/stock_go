const crypto = require("crypto");

const telemetryMetrics = {
  totalRequestsProcessed: 0,
  totalErrorResponses: 0,
  recentLatenciesMs: [],
};

exports.apmRequestProfiler = (req, res, next) => {
  try {
    const startNs = process.hrtime.bigint();
    const requestId = req.headers["x-request-id"] || crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);

    const writeTimingHeader = () => {
      try {
        const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
        const roundedMs = Math.round(elapsedMs * 100) / 100;
        if (!res.headersSent) {
          res.setHeader("X-Response-Time-Ms", `${roundedMs}ms`);
        }
        telemetryMetrics.totalRequestsProcessed += 1;
        if (res.statusCode >= 400) telemetryMetrics.totalErrorResponses += 1;
        telemetryMetrics.recentLatenciesMs.push(roundedMs);
        if (telemetryMetrics.recentLatenciesMs.length > 200) {
          telemetryMetrics.recentLatenciesMs.shift();
        }
      } catch (e) {}
    };

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      writeTimingHeader();
      return originalJson(body);
    };

    next();
  } catch (err) {
    next();
  }
};

exports.getApmMetricsSnapshot = () => {
  try {
    const samples = telemetryMetrics.recentLatenciesMs;
    const avgMs = samples.length > 0 ? Math.round((samples.reduce((a, b) => a + b, 0) / samples.length) * 100) / 100 : 0;
    return {
      totalRequestsProcessed: telemetryMetrics.totalRequestsProcessed,
      totalErrorResponses: telemetryMetrics.totalErrorResponses,
      averageResponseTimeMs: avgMs,
      sampleSize: samples.length,
    };
  } catch (err) {
    return { totalRequestsProcessed: 0, averageResponseTimeMs: 0 };
  }
};

