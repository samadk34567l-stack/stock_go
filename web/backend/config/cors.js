const DEFAULT_DEV_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5000",
  "http://127.0.0.1:5000",
];

const isProductionEnv = (env = process.env) => String(env.NODE_ENV || "").toLowerCase() === "production";

const parseAllowedOrigins = (env = process.env) => {
  const configured = String(env.CORS_ORIGINS || env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (configured.length) return configured;
  // Production never falls back to localhost dev origins; env validation
  // fails the boot, and this empty list fails closed if validation is bypassed.
  return isProductionEnv(env) ? [] : [...DEFAULT_DEV_ORIGINS];
};

const isOriginAllowed = (origin, allowedOrigins = parseAllowedOrigins(), env = process.env) => {
  // Non-browser clients (curl, mobile apps, server-to-server) send no Origin.
  if (!origin) return true;
  const normalized = String(origin).trim().replace(/\/$/, "");
  if (allowedOrigins.includes("*")) return !isProductionEnv(env);
  return allowedOrigins.includes(normalized);
};

const corsOrigin = (origin, callback) => {
  if (isOriginAllowed(origin)) return callback(null, true);
  return callback(new Error("CORS origin is not allowed"));
};

module.exports = { DEFAULT_DEV_ORIGINS, parseAllowedOrigins, isOriginAllowed, corsOrigin };
