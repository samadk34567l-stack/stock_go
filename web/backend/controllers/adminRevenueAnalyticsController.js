const User = require("../models/User");
const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");

exports.getAdminAnalytics = async (req, res) => {
  try {
    const [
      pendingKycCount,
      verifiedShopsCount,
      proSubscribersCount,
      bannedShopsCount,
      activeListingsCount,
      completedProposals,
      disputedDealsCount,
      pendingTopUpsCount,
      revenueTransactions,
    ] = await Promise.all([
      User.countDocuments({ kycStatus: "Pending", role: { $ne: "admin" } }),
      User.countDocuments({ kycStatus: "Approved", role: { $ne: "admin" } }),
      User.countDocuments({ isProWholesaler: true }),
      User.countDocuments({ isBanned: true }),
      Listing.countDocuments({ status: "Active" }),
      Proposal.find({ status: "Completed_Handover" })
        .populate("targetListing", "askingClearancePrice")
        .lean(),
      Proposal.countDocuments({ status: "Rejected_On_Spot" }),
      Transaction.countDocuments({ type: "Wallet_TopUp", status: "Pending_Admin_Approval" }),
      Transaction.find({
        type: { $in: ["Deal_Unlock_Fee", "Featured_Boost_Fee", "Pro_Subscription_Fee"] },
        status: "Approved_Completed",
      }).lean(),
    ]);

    const dealUnlockRevenuePKR = revenueTransactions
      .filter((tx) => tx.type === "Deal_Unlock_Fee")
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

    const featuredBoostRevenuePKR = revenueTransactions
      .filter((tx) => tx.type === "Featured_Boost_Fee")
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

    const proSubscriptionRevenuePKR = revenueTransactions
      .filter((tx) => tx.type === "Pro_Subscription_Fee")
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

    const totalPlatformRevenuePKR =
      dealUnlockRevenuePKR + featuredBoostRevenuePKR + proSubscriptionRevenuePKR;

    const totalGMVTradedPKR = completedProposals.reduce((sum, p) => {
      if (p.proposalType === "Cash_Bid") return sum + (p.offeredCashAmount || 0);
      return sum + (p.targetListing?.askingClearancePrice || 0);
    }, 0);

    const totalCartonsSavedFromWaste = completedProposals.reduce(
      (sum, p) => sum + (p.requestedCartons || 0),
      0
    );

    res.status(200).json({
      success: true,
      adminOverview: {
        pendingKycCount,
        verifiedShopsCount,
        proSubscribersCount,
        bannedShopsCount,
        activeListingsCount,
        completedDealsCount: completedProposals.length,
        disputedDealsCount,
        pendingTopUpsCount,
        totalPlatformRevenuePKR,
        revenueStreamsBreakdown: {
          stream1_DealUnlockCommissionsPKR: dealUnlockRevenuePKR,
          stream2_FeaturedUrgentLotBoostsPKR: featuredBoostRevenuePKR,
          stream3_ProWholesalerSubscriptionsPKR: proSubscriptionRevenuePKR,
        },
        investorImpactMetrics: {
          totalGMVTradedPKR,
          totalCartonsSavedFromWaste,
        },
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

