module.exports = (res, error) => {
  try {
    if (!res || res.headersSent) return;

    if (error && error.name === "ValidationError" && error.errors) {
      const messages = Object.values(error.errors).map((e) =>
        e.kind === "enum" ? `${e.path} ki value ghalat hai` : `${e.path} zaroori hai`
      );
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }
    if (error && error.name === "CastError") {
      return res.status(400).json({ success: false, message: "ID ka format ghalat hai" });
    }
    if (error && error.code === 11000) {
      return res.status(409).json({ success: false, message: "Yeh phone number ya email pehle se registered hai!" });
    }
    if (error && (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError")) {
      return res.status(401).json({ success: false, message: "Token invalid ya expire ho chuka hai!" });
    }
    if (error && error.name === "MulterError") {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return res.status(status).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? "File ka size limit se zyada hai!" : "File upload format ghalat hai!" });
    }
    const status = Number(error?.status || error?.statusCode);
    if (Number.isInteger(status) && status >= 400 && status < 500) {
      return res.status(status).json({ success: false, message: error.message || "Request ghalat hai!" });
    }
    console.error("Server Error:", error ? error.message : "Unknown error");
    return res.status(500).json({ success: false, message: "Server mein masla aa gaya, dobara koshish karein." });
  } catch (fallbackError) {
    console.error("Critical Error Handler Fallback:", fallbackError.message);
  }
};
