const MobileDeviceSession = require("../models/MobileDeviceSession");
const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const Notification = require("../models/Notification");
const handleError = require("../utils/handleError");

exports.registerMobileDeviceAndPushToken = async (req, res) => {
  try {
    const {
      expoPushToken = null,
      fcmDeviceToken = null,
      platform = "android",
      appVersion = "1.0.0",
      deviceModel = "React_Native_Mobile",
      lowDataMode3G = false,
    } = req.body || {};

    const session = await MobileDeviceSession.findOneAndUpdate(
      { user: req.user._id, platform },
      {
        user: req.user._id,
        expoPushToken: expoPushToken ? String(expoPushToken).trim() : null,
        fcmDeviceToken: fcmDeviceToken ? String(fcmDeviceToken).trim() : null,
        platform,
        appVersion: String(appVersion).trim(),
        deviceModel: String(deviceModel).trim(),
        lowDataMode3G: Boolean(lowDataMode3G),
        isActive: true,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(200).json({
      success: true,
      message: `📱 React Native Mobile Device (${platform.toUpperCase()} - ${deviceModel}) aur Push Notification Token register ho gaya!`,
      appVersionPolicy: {
        currentVersion: appVersion,
        latestProductionVersion: "1.0.0",
        forceUpdateRequired: false,
        socketEndpoint: "/",
      },
      deviceSession: session,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMobileOneCallBootstrap = async (req, res) => {
  try {
    const lowData3G = req.query?.lowData3G === "true";
    const feedLimit = lowData3G ? 10 : 20;

    const [activeGatePasses, unreadAlertsCount, topDeals] = await Promise.all([
      Proposal.find({
        $or: [{ buyer: req.user._id }, { seller: req.user._id }],
        status: "GatePass_Active_48h",
      })
        .select("targetListing proposalType requestedCartons offeredCashAmount gatePassCode gatePassExpiresAt buyerHandoverOTP status")
        .limit(10)
        .lean(),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
      Listing.find({ status: "Active", availableCartons: { $gt: 0 } })
        .select("title category stockType conditionGrade totalCartons availableCartons originalWholesaleValue askingClearancePrice urgencyBadge isFeaturedBoost liveBatchImages")
        .sort({ isFeaturedBoost: -1, createdAt: -1 })
        .limit(feedLimit)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      mobileBootstrap: {
        shopProfile: {
          id: req.user._id,
          ownerName: req.user.ownerName,
          shopName: req.user.shopName,
          city: req.user.city,
          area: req.user.area,
          shopCategory: req.user.shopCategory,
          kycStatus: req.user.kycStatus,
          walletBalancePKR: req.user.walletBalance,
          murabahaCreditLimitPKR: req.user.murabahaCreditLimitPKR || 0,
          subscriptionPlanTier: req.user.subscriptionPlanTier,
        },
        unreadBellNotificationsCount: unreadAlertsCount,
        activeGatePassesCount: activeGatePasses.length,
        activeGatePasses,
        homeFeedListings: topDeals,
        lowData3GOptimized: lowData3G,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};
