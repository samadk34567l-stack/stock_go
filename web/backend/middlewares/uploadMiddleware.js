const multer = require("multer");
const { uploadBufferToCloudinary } = require("../config/cloudinary");
const {
  MAX_FILE_SIZE_BYTES,
  MAX_BASE64_FALLBACK_BYTES,
  MAX_BASE64_FALLBACK_TOTAL_BYTES,
} = require("../utils/uploadLimits");

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/wav",
  "audio/webm",
  "audio/ogg",
  "video/mp4",
  "video/quicktime",
  "application/pdf",
];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  try {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Sirf Image (JPG/PNG/WEBP/HEIC), Audio Voice-Note (M4A/MP3/WAV), MP4 Video ya PDF allow hai!"), false);
    }
  } catch (err) {
    cb(err, false);
  }
};

const multerUpload = multer({ storage, limits: { fileSize: MAX_FILE_SIZE_BYTES }, fileFilter });

const isCloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

const bufferToFallbackDataUrl = (file) =>
  `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;

const multerErrorResponse = (res, err, sizeMessage) => {
  const isTooLarge = err.code === "LIMIT_FILE_SIZE";
  return res.status(isTooLarge ? 413 : 400).json({
    success: false,
    message: isTooLarge ? sizeMessage : err.message,
  });
};

// Base64 fallbacks are stored in MongoDB, so they are capped: when Cloudinary
// is not configured only small files (<=1MB each, <=2MB total) may fall back;
// anything larger is rejected instead of silently storing a huge data URL.
// When Cloudinary IS configured, an upload failure is reported (502) rather
// than masked by a fallback.
const fallbackTooLarge = (files) =>
  files.some((file) => file.size > MAX_BASE64_FALLBACK_BYTES) ||
  files.reduce((sum, file) => sum + file.size, 0) > MAX_BASE64_FALLBACK_TOTAL_BYTES;

const fallbackRejected = (res) =>
  res.status(413).json({
    success: false,
    message:
      "Cloudinary configured nahi hai aur file base64 fallback limit (har file 1MB, kul 2MB) se bari hai. Choti file bhejein ya Cloudinary keys set karein!",
  });

const cloudinaryFailed = (res) =>
  res.status(502).json({
    success: false,
    message: "File Cloudinary par upload nahi ho saki, dobara koshish karein!",
  });

exports.uploadSingleImage = (fieldName, folderName = "stockgo_uploads") => async (req, res, next) => {
  multerUpload.single(fieldName)(req, res, async (err) => {
    try {
      if (err) return multerErrorResponse(res, err, "File ka size 10MB se kam hona chahiye!");
      if (!req.file) return next();
      req.body = req.body || {};

      if (isCloudinaryConfigured()) {
        try {
          req.body[fieldName] = await uploadBufferToCloudinary(req.file.buffer, folderName);
          return next();
        } catch (cloudErr) {
          return cloudinaryFailed(res);
        }
      }

      if (fallbackTooLarge([req.file])) return fallbackRejected(res);
      req.body[fieldName] = bufferToFallbackDataUrl(req.file);
      next();
    } catch (uploadError) {
      return res.status(500).json({ success: false, message: "File process karne mein masla aaya!" });
    }
  });
};

exports.uploadMultipleImages = (fieldName, maxCount = 5, folderName = "stockgo_batches") => async (req, res, next) => {
  multerUpload.array(fieldName, maxCount)(req, res, async (err) => {
    try {
      if (err) return multerErrorResponse(res, err, "Har file ka size 10MB se kam hona chahiye!");
      if (!req.files || req.files.length === 0) return next();
      req.body = req.body || {};

      if (isCloudinaryConfigured()) {
        try {
          req.body[fieldName] = await Promise.all(
            req.files.map((file) => uploadBufferToCloudinary(file.buffer, folderName))
          );
          return next();
        } catch (cloudErr) {
          return cloudinaryFailed(res);
        }
      }

      if (fallbackTooLarge(req.files)) return fallbackRejected(res);
      req.body[fieldName] = req.files.map((file) => bufferToFallbackDataUrl(file));
      next();
    } catch (uploadError) {
      return res.status(500).json({ success: false, message: "Batch files process karne mein masla aaya!" });
    }
  });
};
