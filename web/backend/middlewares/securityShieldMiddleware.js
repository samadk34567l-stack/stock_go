const ipRateStore = new Map();

const cleanExpiredBuckets = () => {
  try {
    const now = Date.now();
    for (const [key, bucket] of ipRateStore.entries()) {
      if (now > bucket.resetAt) ipRateStore.delete(key);
    }
  } catch (err) {
    ipRateStore.clear();
  }
};

const cleanupInterval = setInterval(cleanExpiredBuckets, 5 * 60 * 1000);
if (cleanupInterval.unref) cleanupInterval.unref();

const sanitizeDeep = (value) => {
  try {
    if (typeof value === "string") {
      return value
        .replace(/<\s*\/?\s*script\b[^>]*>/gi, "")
        .replace(/javascript\s*:/gi, "")
        .replace(/on(error|load|click|mouseover)\s*=/gi, "");
    }
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) {
        value[i] = sanitizeDeep(value[i]);
      }
      return value;
    }
    if (value && typeof value === "object") {
      for (const key of Object.keys(value)) {
        if (
          key.startsWith("$") ||
          key.includes(".") ||
          key === "__proto__" ||
          key === "constructor" ||
          key === "prototype"
        ) {
          delete value[key];
        } else {
          value[key] = sanitizeDeep(value[key]);
        }
      }
    }
    return value;
  } catch (err) {
    return value;
  }
};

exports.applySecurityHeadersAndSanitizer = (req, res, next) => {
  try {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
    res.setHeader("Cross-Origin-Resource-Policy", "same-site");
    if (String(req.path || "").startsWith("/api") || req.path === "/health" || req.path === "/ready") {
      res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    }

    if (req.body) sanitizeDeep(req.body);
    if (req.query) sanitizeDeep(req.query);
    if (req.params) sanitizeDeep(req.params);
    next();
  } catch (err) {
    next();
  }
};

exports.rateLimitGuard = (maxRequests = 250, windowMs = 60 * 1000) => (req, res, next) => {
  try {
    const clientIp = req.ip || req.headers["x-forwarded-for"] || "local";
    const isAuthRoute = req.originalUrl && (req.originalUrl.startsWith("/api/auth/login") || req.originalUrl.startsWith("/api/auth/register"));
    const limit = isAuthRoute ? 20 : maxRequests;
    const key = `${clientIp}:${isAuthRoute ? "auth" : "api"}`;
    const now = Date.now();

    let bucket = ipRateStore.get(key);
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 1, resetAt: now + windowMs };
      ipRateStore.set(key, bucket);
      return next();
    }

    bucket.count += 1;
    if (bucket.count > limit) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
      return res.status(429).json({
        success: false,
        message: "Security Firewall: Bohat zyada requests bheji gayi hain. 1 minute baad dobara koshish karein!",
      });
    }
    next();
  } catch (err) {
    next();
  }
};

