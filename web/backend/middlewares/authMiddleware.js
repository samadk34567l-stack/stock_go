const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Login zaroori hai!" });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ success: false, message: "Server auth configuration missing hai!" });
    }
    const decoded = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({ success: false, message: "User nahi mila!" });
    }

    if (user.isBanned) {
      return res.status(403).json({ success: false, message: "Aap ka account block hai!" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Token invalid ya expire ho chuka hai!" });
  }
};

exports.adminOnly = (req, res, next) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Yeh kaam sirf Admin kar sakta hai!" });
    }
    next();
  } catch (error) {
    return res.status(500).json({ success: false, message: "Middleware error!" });
  }
};

exports.kycApproved = (req, res, next) => {
  try {
    if (!req.user || req.user.kycStatus !== "Approved") {
      return res.status(403).json({
        success: false,
        message: "Pehle apni Shop KYC approve karwayein!",
      });
    }
    next();
  } catch (error) {
    return res.status(500).json({ success: false, message: "Middleware error!" });
  }
};

exports.requireVerifiedShop = exports.kycApproved;



exports.drugLicenseRequired = (req, res, next) => {
  try {
    if (req.body && req.body.category === "Medical" && (!req.user || !req.user.hasDrugLicense)) {
      return res.status(403).json({
        success: false,
        message: "Medicine ka maal sirf Drug License wale medical store hi le ya bech sakte hain!",
      });
    }
    next();
  } catch (error) {
    return res.status(500).json({ success: false, message: "Middleware error!" });
  }
};

exports.optionalAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    if (header.startsWith("Bearer ") && process.env.JWT_SECRET) {
      const decoded = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (user && !user.isBanned) {
        req.user = user;
      }
    }
  } catch (error) {
    req.user = null;
  }
  next();
};

