const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");

exports.getPendingTopUps = async (req, res) => {
  try {
    const list = await Transaction.find({
      type: "Wallet_TopUp",
      status: "Pending_Admin_Approval",
    })
      .populate("user", "ownerName shopName phone email walletBalance")
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: list.length,
      pendingTopUps: list,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMyWalletLedger = async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user._id })
      .populate("relatedProposal", "proposalType offeredCashAmount gatePassCode status")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      walletBalance: req.user.walletBalance,
      hasFreeDealPass: req.user.hasFreeDealPass,
      isProWholesaler: req.user.isProWholesaler,
      proSubscriptionExpiresAt: req.user.proSubscriptionExpiresAt,
      completedDealsCount: req.user.completedDealsCount,
      loyaltyTier: req.user.completedDealsCount >= 5 ? "Gold_Trusted_Seller" : "Standard_Verified",
      transactionsCount: transactions.length,
      transactions,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.subscribeProWholesaler = async (req, res) => {
  try {
    const PRO_MONTHLY_FEE = 3000;
    const now = new Date();

    if (
      req.user.isProWholesaler &&
      req.user.proSubscriptionExpiresAt &&
      new Date(req.user.proSubscriptionExpiresAt) > now
    ) {
      return res.status(400).json({
        success: false,
        message: "Aap ki Pro Wholesaler Subscription pehle se active hai!",
        expiresAt: req.user.proSubscriptionExpiresAt,
      });
    }

    if (req.user.walletBalance < PRO_MONTHLY_FEE) {
      return res.status(400).json({
        success: false,
        message: `Pro Wholesaler Subscription (PKR ${PRO_MONTHLY_FEE}/month) ke liye Wallet balance kam hai!`,
        requiredFee: PRO_MONTHLY_FEE,
        currentBalance: req.user.walletBalance,
      });
    }

    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    req.user.walletBalance -= PRO_MONTHLY_FEE;
    req.user.isProWholesaler = true;
    req.user.proSubscriptionExpiresAt = expiresAt;
    await req.user.save();

    const tx = await Transaction.create({
      user: req.user._id,
      type: "Pro_Subscription_Fee",
      amount: -PRO_MONTHLY_FEE,
      paymentMethod: "Wallet_Internal",
      status: "Approved_Completed",
    });

    res.status(200).json({
      success: true,
      message: "Mubarak ho! PKR 3,000/month Pro Wholesaler Plan activate ho gaya (Pro benefits active; deal commission fixed 1% seller aur 1% buyer rahega).",
      walletBalance: req.user.walletBalance,
      isProWholesaler: req.user.isProWholesaler,
      proSubscriptionExpiresAt: expiresAt,
      transaction: tx,
    });
  } catch (error) {
    handleError(res, error);
  }
};

