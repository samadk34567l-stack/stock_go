const mongoose = require("mongoose");
const User = require("../models/User");
const handleError = require("../utils/handleError");

exports.getKycList = async (req, res) => {
  try {
    const status = req.query.status || "Pending";
    if (!["Pending", "Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "status sirf Pending, Approved, ya Rejected ho sakta hai!" });
    }
    const shops = await User.find({ kycStatus: status, role: { $ne: "admin" } }).select("-password").sort({ createdAt: 1 });
    res.status(200).json({ success: true, count: shops.length, shops });
  } catch (error) {
    handleError(res, error);
  }
};

exports.verifyShopKYC = async (req, res) => {
  try {
    const { userId } = req.params || {};
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ success: false, message: "User ID ghalat hai!" });
    }

    const { kycStatus, role, hasDrugLicense, corporateBrandType, officialBrandTitle } = req.body || {};
    if (!["Approved", "Rejected"].includes(kycStatus)) {
      return res.status(400).json({ success: false, message: "kycStatus sirf 'Approved' ya 'Rejected' ho sakta hai!" });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "Dukandar nahi mila!" });

    if (kycStatus === "Approved") {
      const targetRole = role || "verified_shopkeeper";
      if (!["verified_shopkeeper", "bulk_liquidator", "corporate_brand_factory"].includes(targetRole)) {
        return res.status(400).json({
          success: false,
          message: "role sirf verified_shopkeeper, bulk_liquidator ya corporate_brand_factory ho sakta hai!",
        });
      }
      user.kycStatus = "Approved";
      user.role = targetRole;
      user.hasDrugLicense = Boolean(hasDrugLicense);

      if (targetRole === "corporate_brand_factory") {
        user.isOfficialBrandFactory = true;
        user.corporateBrandType = corporateBrandType || "Local_Manufacturing_Factory";
        user.officialBrandTitle = officialBrandTitle || `${user.shopName} (Official Factory Direct)`;
      } else {
        user.isOfficialBrandFactory = false;
        user.corporateBrandType = "None";
        user.officialBrandTitle = null;
      }

      if (user.completedDealsCount === 0) user.hasFreeDealPass = true;
      if (user.referredBy) {
        await User.findByIdAndUpdate(user.referredBy, {
          $set: { hasFreeDealPass: true },
          $inc: { referralRewardsEarnedCount: 1 },
        });
      }
    } else {
      user.kycStatus = "Rejected";
      user.role = "pending_user";
      user.hasDrugLicense = false;
    }

    await user.save();
    res.status(200).json({
      success: true,
      message: `${user.shopName} ki KYC status '${user.kycStatus}' ho gayi!`,
      shop: {
        id: user._id, ownerName: user.ownerName, shopName: user.shopName, shopCategory: user.shopCategory,
        role: user.role, kycStatus: user.kycStatus, hasDrugLicense: user.hasDrugLicense,
        walletBalance: user.walletBalance, hasFreeDealPass: user.hasFreeDealPass,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};
