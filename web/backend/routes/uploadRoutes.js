const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { uploadSingleImage, uploadMultipleImages } = require("../middlewares/uploadMiddleware");
const {
  handleSingleCloudinaryUpload,
  handleMultipleCloudinaryUploads,
  handleMobileBase64Upload,
} = require("../controllers/cloudinaryUploadController");

// Uploads write to Cloudinary/Mongo fallback storage, so every upload route
// requires a logged-in shop. Registration KYC upload stays on /api/auth/register.
router.use(protect);

router.post("/single", uploadSingleImage("image", "stockgo_general"), handleSingleCloudinaryUpload);
router.post("/voice-note", uploadSingleImage("voiceNote", "stockgo_voicenotes"), handleSingleCloudinaryUpload);
router.post("/multiple", uploadMultipleImages("images", 5, "stockgo_batches"), handleMultipleCloudinaryUploads);
router.post("/mobile-base64", handleMobileBase64Upload);

module.exports = router;
