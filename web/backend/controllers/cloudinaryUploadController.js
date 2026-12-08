const { uploadBase64ToCloudinary } = require("../config/cloudinary");
const handleError = require("../utils/handleError");
const {
  MAX_MOBILE_BASE64_BYTES,
  estimateBase64DecodedBytes,
  isValidBase64Payload,
  isDataUrl,
  isOversizedDataUrl,
} = require("../utils/uploadLimits");

const storedValueError = (value) => {
  if (!isDataUrl(value)) return null;
  if (!isValidBase64Payload(value)) {
    return { status: 400, message: "Image data ka format ghalat hai!" };
  }
  if (isOversizedDataUrl(value)) {
    return {
      status: 413,
      message: "Image data bohat bara hai: base64 image 1MB se zyada store nahi ho sakti, file upload use karein!",
    };
  }
  return null;
};

exports.handleSingleCloudinaryUpload = async (req, res) => {
  try {
    const fileUrl = req.body?.image || req.body?.voiceNote || req.body?.file;
    if (!fileUrl) {
      return res.status(400).json({
        success: false,
        message: "Koi media file select nahi ki gayi ('image' ya 'voiceNote' field mein file bhejein)!",
      });
    }

    const valueError = storedValueError(fileUrl);
    if (valueError) return res.status(valueError.status).json({ success: false, message: valueError.message });

    res.status(200).json({
      success: true,
      message: "Media file Cloudinary par kamyabi se upload ho gayi!",
      imageUrl: fileUrl,
      mediaUrl: fileUrl,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.handleMultipleCloudinaryUploads = async (req, res) => {
  try {
    if (!req.body || !req.body.images || req.body.images.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Koi image files select nahi ki gayin ('images' field mein files bhejein)!",
      });
    }

    for (const image of req.body.images) {
      const valueError = storedValueError(image);
      if (valueError) return res.status(valueError.status).json({ success: false, message: valueError.message });
    }

    res.status(200).json({
      success: true,
      message: `${req.body.images.length} files Cloudinary par kamyabi se upload ho gayin!`,
      imageUrls: req.body.images,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.handleMobileBase64Upload = async (req, res) => {
  try {
    const { base64Data, folderName = "stockgo_mobile_rn" } = req.body || {};
    if (!base64Data || String(base64Data).trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: "React Native Mobile Upload ke liye 'base64Data' string bhejna zaroori hai!",
      });
    }

    if (!isValidBase64Payload(base64Data)) {
      return res.status(400).json({
        success: false,
        message: "base64Data ka format ghalat hai!",
      });
    }

    if (estimateBase64DecodedBytes(base64Data) > MAX_MOBILE_BASE64_BYTES) {
      return res.status(413).json({
        success: false,
        message: "Base64 file bohat bari hai: decoded size 3MB se zyada nahi hona chahiye!",
      });
    }

    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return res.status(503).json({
        success: false,
        message: "Cloudinary configured nahi hai: .env file mein Cloudinary keys set karein!",
      });
    }

    const safeFolder = /^[A-Za-z0-9_\-/]{1,100}$/.test(String(folderName)) ? String(folderName) : "stockgo_mobile_rn";
    const secureUrl = await uploadBase64ToCloudinary(base64Data, safeFolder);
    res.status(200).json({
      success: true,
      message: "React Native Base64 Media Cloudinary par upload ho gayi!",
      mediaUrl: secureUrl,
      imageUrl: secureUrl,
    });
  } catch (error) {
    handleError(res, error);
  }
};
