const cloudinary = require("cloudinary").v2;
const {
  MAX_FILE_SIZE_BYTES,
  MAX_MOBILE_BASE64_BYTES,
  estimateBase64DecodedBytes,
  isValidBase64Payload,
  oversizedError,
} = require("../utils/uploadLimits");

const configureCloudinary = () => {
  try {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  } catch (error) {
    console.error("Cloudinary Config Error:", error.message);
  }
};

const uploadBufferToCloudinary = (fileBuffer, folder = "stockgo_uploads") => {
  try {
    if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
      const error = new Error("Upload ke liye file data nahi mila!");
      error.status = 400;
      return Promise.reject(error);
    }
    if (fileBuffer.length > MAX_FILE_SIZE_BYTES) {
      return Promise.reject(oversizedError("File ka size 10MB se kam hona chahiye!"));
    }
    configureCloudinary();
    return new Promise((resolve, reject) => {
      try {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: "auto",
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result.secure_url);
          }
        );
        stream.end(fileBuffer);
      } catch (streamError) {
        reject(streamError);
      }
    });
  } catch (error) {
    return Promise.reject(error);
  }
};

const uploadBase64ToCloudinary = async (base64String, folder = "stockgo_mobile") => {
  if (!isValidBase64Payload(base64String)) {
    const error = new Error("base64Data ka format ghalat hai!");
    error.status = 400;
    throw error;
  }
  if (estimateBase64DecodedBytes(base64String) > MAX_MOBILE_BASE64_BYTES) {
    throw oversizedError("Base64 file bohat bari hai: decoded size 3MB se zyada nahi hona chahiye!");
  }
  configureCloudinary();
  const formatted = String(base64String).startsWith("data:")
    ? String(base64String)
    : `data:image/jpeg;base64,${base64String}`;
  const result = await cloudinary.uploader.upload(formatted, {
    folder,
    resource_type: "auto",
  });
  return result.secure_url;
};

module.exports = { cloudinary, uploadBufferToCloudinary, uploadBase64ToCloudinary };
