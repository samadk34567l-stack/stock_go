const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const handleError = require("../utils/handleError");

// Compared against when the account does not exist so login timing does not
// reveal whether an email/phone is registered.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("stockgo-dummy-password-for-timing", 10);

exports.loginShop = async (req, res) => {
  try {
    const body = req.body || {};
    const identifier = String(body.email || body.phone || body.identifier || "").trim();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Email / Phone Number aur Password dono zaroori hain!",
      });
    }

    const lowered = identifier.toLowerCase();
    const user = await User.findOne({
      $or: [{ email: lowered }, { phone: identifier }],
    });

    if (!user) {
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
      return res.status(400).json({ success: false, message: "Ghalat Email/Phone ya Password!" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Ghalat Email/Phone ya Password!" });
    }

    if (user.isBanned) {
      return res.status(403).json({
        success: false,
        message: "Aap ka account 3 fraud strikes ki wajah se block hai.",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role, kycStatus: user.kycStatus },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      success: true,
      message: `Khush Aamdeed, ${user.shopName}! Login Kamyab raha.`,
      token,
      user: {
        id: user._id,
        ownerName: user.ownerName,
        phone: user.phone,
        email: user.email,
        shopName: user.shopName,
        shopCategory: user.shopCategory,
        city: user.city,
        area: user.area,
        fullAddress: user.fullAddress,
        role: user.role,
        kycStatus: user.kycStatus,
        hasDrugLicense: user.hasDrugLicense,
        walletBalance: user.walletBalance,
        hasFreeDealPass: user.hasFreeDealPass,
        completedDealsCount: user.completedDealsCount,
        fraudStrikes: user.fraudStrikes,
        referralCode: user.referralCode,
        subscriptionPlanTier: user.subscriptionPlanTier,
        murabahaCreditLimitPKR: user.murabahaCreditLimitPKR,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMe = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    handleError(res, error);
  }
};
