const Listing = require("../models/Listing");
const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");

const SAAS_PLANS = {
  Silver_Pro_3K: { feePKR: 3000, murabahaLimitPKR: 150000, label: "Silver Pro Wholesaler (PKR 3,000/mo)" },
  Gold_Arbitrage_10K: { feePKR: 10000, murabahaLimitPKR: 350000, label: "Gold Arbitrage & Sniper Bot (PKR 10,000/mo)" },
  Enterprise_Factory_25K: { feePKR: 25000, murabahaLimitPKR: 1000000, label: "Enterprise Factory & Bulk Liquidator (PKR 25,000/mo)" },
};

exports.subscribeVipSaaSPlan = async (req, res) => {
  try {
    const planTier = req.body?.planTier || "Silver_Pro_3K";
    const planConfig = SAAS_PLANS[planTier];
    if (!planConfig) {
      return res.status(400).json({
        success: false,
        message: "planTier sirf Silver_Pro_3K, Gold_Arbitrage_10K, ya Enterprise_Factory_25K ho sakta hai!",
      });
    }
    if (req.user.walletBalance < planConfig.feePKR) {
      return res.status(400).json({
        success: false,
        message: `${planConfig.label} activate karne ke liye Wallet mein PKR ${planConfig.feePKR} hona zaroori hai!`,
        requiredFeePKR: planConfig.feePKR,
        currentWalletBalance: req.user.walletBalance,
      });
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    req.user.walletBalance -= planConfig.feePKR;
    req.user.isProWholesaler = true;
    req.user.subscriptionPlanTier = planTier;
    req.user.proSubscriptionExpiresAt = expiresAt;
    req.user.murabahaCreditLimitPKR = Math.max(req.user.murabahaCreditLimitPKR || 0, planConfig.murabahaLimitPKR);
    await req.user.save();

    const tx = await Transaction.create({
      user: req.user._id, type: "Pro_Subscription_Fee", amount: -planConfig.feePKR,
      paymentMethod: "Wallet_Internal", status: "Approved_Completed",
    });

    res.status(200).json({
      success: true,
      message: `Mubarak ho! ${planConfig.label} activate ho gaya! (2-Hour VIP Early Access + VIP benefits + PKR ${req.user.murabahaCreditLimitPKR} Murabaha Credit Line Unlocked).`,
      subscriptionDetails: {
        subscriptionPlanTier: req.user.subscriptionPlanTier, isProWholesaler: req.user.isProWholesaler,
        expiresAt, murabahaCreditLimitPKR: req.user.murabahaCreditLimitPKR,
        remainingWalletBalancePKR: req.user.walletBalance,
      },
      transaction: tx,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getVipEarlyAccessFeed = async (req, res) => {
  try {
    const now = new Date();
    const isPaidPro = Boolean(req.user && req.user.isProWholesaler && req.user.proSubscriptionExpiresAt && new Date(req.user.proSubscriptionExpiresAt) > now);

    const vipLots = await Listing.find({
      status: "Active", availableCartons: { $gt: 0 },
      $or: [{ vipEarlyAccessUntil: { $gt: now } }, { isCorporateFactoryDirect: true }],
    })
      .populate("seller", "city area shopCategory officialBrandTitle ratingAverage")
      .sort({ createdAt: -1 }).limit(30).lean();

    const formatted = vipLots.map((lot) => {
      const discountPercent = Math.round(((lot.originalWholesaleValue - lot.askingClearancePrice) / lot.originalWholesaleValue) * 100);
      if (!isPaidPro && req.user?.role !== "admin") {
        return {
          listingId: null, vipLocked: true, category: lot.category, discountPercent,
          totalCartons: lot.totalCartons, city: lot.seller?.city,
          upgradePrompt: "🔒 VIP 2-Hour Early Access Goldmine Lot! Paid Pro Subscription lein taake aam market se 2 ghantay pehle yeh sasta maal utha sakein.",
        };
      }
      return { ...lot, vipLocked: false, discountPercent };
    });

    res.status(200).json({
      success: true, isViewerPaidSubscriber: isPaidPro, count: formatted.length, vipEarlyAccessLots: formatted,
    });
  } catch (error) {
    handleError(res, error);
  }
};
