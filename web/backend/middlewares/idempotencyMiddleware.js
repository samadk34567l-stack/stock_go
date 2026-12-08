const idempotencyStore = new Map();
const IDEMPOTENCY_TTL_MS = 60 * 1000;

const pruneExpiredIdempotencyKeys = () => {
  try {
    const now = Date.now();
    for (const [key, entry] of idempotencyStore.entries()) {
      if (now > entry.expiresAt) idempotencyStore.delete(key);
    }
  } catch (err) {
    idempotencyStore.clear();
  }
};

const timer = setInterval(pruneExpiredIdempotencyKeys, 60 * 1000);
if (timer.unref) timer.unref();

exports.idempotencyGuard = (req, res, next) => {
  try {
    if (!["POST", "PUT"].includes(req.method)) return next();

    const idemKey = req.headers["x-idempotency-key"];
    if (!idemKey || String(idemKey).trim().length < 6) return next();

    const userScope = req.headers.authorization ? req.headers.authorization.slice(-16) : req.ip || "anon";
    const compositeKey = `${userScope}:${req.method}:${req.originalUrl}:${String(idemKey).trim()}`;
    const existing = idempotencyStore.get(compositeKey);

    if (existing && Date.now() <= existing.expiresAt) {
      res.setHeader("X-Idempotent-Replay", "true");
      return res.status(existing.statusCode).json(existing.body);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      try {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          idempotencyStore.set(compositeKey, {
            statusCode: res.statusCode,
            body,
            expiresAt: Date.now() + IDEMPOTENCY_TTL_MS,
          });
        }
      } catch (err) {}
      return originalJson(body);
    };

    next();
  } catch (err) {
    next();
  }
};

