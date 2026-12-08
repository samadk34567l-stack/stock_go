const { getCachedValue, setCachedValue, flushAllCache } = require("../config/memoryCache");

exports.autoCacheAndInvalidate = (ttlSeconds = 15) => (req, res, next) => {
  try {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      flushAllCache();
      return next();
    }

    if (req.method !== "GET") return next();

    const url = req.originalUrl || req.url || "";
    const isPublicFeed =
      url.startsWith("/api/listings") ||
      url.startsWith("/api/seasonal-mela/feed") ||
      url.startsWith("/api/bonus-scheme/feed") ||
      url.startsWith("/api/godam-safai-pallets/feed") ||
      url.startsWith("/api/cold-chain-vault/feed") ||
      url.startsWith("/api/port-containers/feed") ||
      url.startsWith("/api/export-leftovers/feed") ||
      url.startsWith("/api/outer-box-damp/feed") ||
      url.startsWith("/api/weekly-bazar-stalls/feed") ||
      url.startsWith("/api/wanted-stock-demand");

    if (!isPublicFeed || req.headers.authorization) {
      return next();
    }

    const cacheKey = `GET:${url}`;
    const cachedBody = getCachedValue(cacheKey);
    if (cachedBody) {
      res.setHeader("X-Cache", "HIT-MEMORY-0MS");
      return res.status(200).json(cachedBody);
    }

    res.setHeader("X-Cache", "MISS");
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      try {
        if (res.statusCode === 200 && body && body.success) {
          setCachedValue(cacheKey, body, ttlSeconds);
        }
      } catch (e) {}
      return originalJson(body);
    };

    next();
  } catch (err) {
    next();
  }
};

