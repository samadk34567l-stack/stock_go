// Shared upload size limits. Files uploaded to Cloudinary may be up to
// MAX_FILE_SIZE_BYTES, but base64 data URLs that would be stored in MongoDB
// (the no-Cloudinary fallback, or JSON-supplied image strings) are capped far
// lower so a single document can never bloat toward MongoDB's 16MB limit.
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_BASE64_FALLBACK_BYTES = 1 * 1024 * 1024;
const MAX_BASE64_FALLBACK_TOTAL_BYTES = 2 * 1024 * 1024;
const MAX_MOBILE_BASE64_BYTES = 3 * 1024 * 1024;

const stripDataUrlPrefix = (value) => {
  const text = String(value || "");
  const commaIndex = text.indexOf(",");
  if (text.startsWith("data:") && commaIndex !== -1) return text.slice(commaIndex + 1);
  return text;
};

const estimateBase64DecodedBytes = (value) => {
  const compact = stripDataUrlPrefix(value).replace(/\s/g, "");
  if (!compact) return 0;
  const padding = compact.endsWith("==") ? 2 : compact.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((compact.length * 3) / 4) - padding);
};

const isValidBase64Payload = (value) => {
  const compact = stripDataUrlPrefix(value).replace(/\s/g, "");
  if (compact.length < 4) return false;
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(compact)) return false;
  // A base64 length of 1 mod 4 can never be valid.
  return compact.length % 4 !== 1;
};

const isDataUrl = (value) => typeof value === "string" && value.startsWith("data:") && value.includes(";base64,");

const dataUrlDecodedBytes = (value) => (isDataUrl(value) ? estimateBase64DecodedBytes(value) : null);

const isOversizedDataUrl = (value, maxBytes = MAX_BASE64_FALLBACK_BYTES) => {
  const bytes = dataUrlDecodedBytes(value);
  return bytes !== null && bytes > maxBytes;
};

const oversizedError = (message) => {
  const error = new Error(message);
  error.status = 413;
  return error;
};

module.exports = {
  MAX_FILE_SIZE_BYTES,
  MAX_BASE64_FALLBACK_BYTES,
  MAX_BASE64_FALLBACK_TOTAL_BYTES,
  MAX_MOBILE_BASE64_BYTES,
  estimateBase64DecodedBytes,
  isValidBase64Payload,
  isDataUrl,
  dataUrlDecodedBytes,
  isOversizedDataUrl,
  oversizedError,
};
