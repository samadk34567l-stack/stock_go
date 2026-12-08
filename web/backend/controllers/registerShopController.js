const User = require("../models/User");
const ReferralReward = require("../models/ReferralReward");
const { createNotification } = require("../utils/engagement");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const handleError = require("../utils/handleError");
const { isOversizedDataUrl } = require("../utils/uploadLimits");

const REGISTER_FIELDS = [
  "ownerName",
  "phone",
  "email",
  "password",
  "shopName",
  "shopCategory",
  "city",
  "area",
  "fullAddress",
];

const findMissing = (body, fields) =>
  fields.filter((f) => typeof body[f] !== "string" || body[f].trim() === "");

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Demo/local onboarding auto-approves KYC so the localhost test flow works.
// Production never auto-approves: an admin must verify KYC and drug licence.
const shouldAutoApproveKyc = () =>
  String(process.env.NODE_ENV || "").toLowerCase() !== "production" &&
  String(process.env.AUTO_APPROVE_KYC || "").toLowerCase() !== "false";

exports.registerShop = async (req, res) => {
  try {
    const body = req.body || {};
    const requestedRole = "verified_shopkeeper";
    const missing = findMissing(body, REGISTER_FIELDS);
    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Yeh fields zaroori hain: ${missing.join(", ")}`,
      });
    }

    const email = body.email.trim().toLowerCase();
    const phone = body.phone.trim();

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: "Email ka format ghalat hai!" });
    }
    if (body.password.length < 8 || body.password.length > 128) {
      return res.status(400).json({ success: false, message: "Password 8 se 128 characters ke darmiyan hona chahiye!" });
    }

    const existingUser = await User.findOne({ $or: [{ phone }, { email }] });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Yeh phone number ya email pehle se registered hai!",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(body.password, salt);

    let referrer = null;
    if (body.referralCode && String(body.referralCode).trim() !== "") {
      referrer = await User.findOne({ referralCode: String(body.referralCode).trim().toUpperCase() });
    }

    if (isOversizedDataUrl(body.kycDocumentImage)) {
      return res.status(413).json({
        success: false,
        message: "KYC image data bohat bara hai: base64 image 1MB se zyada store nahi ho sakti, file upload use karein!",
      });
    }

    const generatedReferralCode = `SG-${body.city.trim().slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const kycImage =
      body.kycDocumentImage && String(body.kycDocumentImage).trim() !== ""
        ? String(body.kycDocumentImage).trim()
        : "https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg";

    const autoApproveKyc = shouldAutoApproveKyc();
    const newUser = await User.create({
      ownerName: body.ownerName.trim(),
      phone,
      email,
      password: hashedPassword,
      shopName: body.shopName.trim(),
      shopCategory: body.shopCategory,
      city: body.city.trim(),
      area: body.area.trim(),
      fullAddress: body.fullAddress.trim(),
      kycDocumentImage: kycImage,
      hasDrugLicense: autoApproveKyc && (body.hasDrugLicense === true || body.hasDrugLicense === "true"),
      role: autoApproveKyc ? requestedRole : "pending_user",
      requestedRole,
      kycStatus: autoApproveKyc ? "Approved" : "Pending",
      walletBalance: 0,
      hasFreeDealPass: true,
      referralCode: generatedReferralCode,
      referredBy: referrer ? referrer._id : null,
    });

    if (referrer) {
      newUser.referralPoints = 50;
      referrer.referralPoints = Number(referrer.referralPoints || 0) + 100;
      referrer.referralRewardsEarnedCount = Number(referrer.referralRewardsEarnedCount || 0) + 1;
      await Promise.all([newUser.save(), referrer.save()]);
      await ReferralReward.create({ referrer: referrer._id, referredUser: newUser._id, referralCode: String(body.referralCode).trim().toUpperCase() });
      await createNotification({ recipient: referrer._id, alertType: "Referral_Reward", title: "Referral reward mil gaya", message: `${newUser.shopName} ne aap ka referral code use kiya. 100 points add ho gaye.` });
    }

    const token = jwt.sign(
      { id: newUser._id, role: newUser.role, kycStatus: newUser.kycStatus },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      success: true,
      message: autoApproveKyc
        ? "Mubarak ho! Aap ka Verified StockGo Shop Account ban gaya hai!"
        : "Mubarak ho! Aap ka StockGo Shop Account ban gaya hai. KYC approval ke baad verified features unlock honge!",
      token,
      userId: newUser._id,
      yourReferralCode: generatedReferralCode,
      user: newUser,
    });
  } catch (error) {
    handleError(res, error);
  }
};
