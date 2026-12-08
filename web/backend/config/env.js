const isProduction = (env = process.env) => String(env.NODE_ENV || "").toLowerCase() === "production";

const hasCloudinaryConfig = (env = process.env) =>
  Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

const parseOrigins = (env = process.env) =>
  String(env.CORS_ORIGINS || env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

// Production must fail fast instead of booting with demo defaults. Local/dev
// and tests intentionally keep the forgiving defaults used by the localhost
// package, so validation only hard-fails when NODE_ENV=production.
const validateProductionEnv = (env = process.env) => {
  if (!isProduction(env)) return { ok: true, errors: [] };

  const errors = [];
  if (!env.MONGO_URI) errors.push("MONGO_URI is required in production");
  if (!env.JWT_SECRET || String(env.JWT_SECRET).length < 32) {
    errors.push("JWT_SECRET is required in production and must be at least 32 characters");
  }

  const origins = parseOrigins(env);
  if (origins.length === 0) errors.push("CORS_ORIGINS is required in production");
  if (origins.includes("*")) errors.push("CORS_ORIGINS must not contain * in production");
  if (origins.some((origin) => !/^https:\/\//i.test(origin))) {
    errors.push("CORS_ORIGINS must use https:// origins in production");
  }

  if (!hasCloudinaryConfig(env) && String(env.ALLOW_BASE64_UPLOAD_FALLBACK || "").toLowerCase() !== "true") {
    errors.push("Cloudinary keys are required in production unless ALLOW_BASE64_UPLOAD_FALLBACK=true is explicitly set");
  }

  return { ok: errors.length === 0, errors };
};

module.exports = { isProduction, hasCloudinaryConfig, validateProductionEnv };
