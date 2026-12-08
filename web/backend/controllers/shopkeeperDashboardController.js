const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");
const { computeB2BCreditProfile } = require("./b2bCreditScoreController");

exports.getShopkeeperDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const [myListings, incomingProposals, outgoingProposals, myTransactions] = await Promise.all([
      Listing.find({ seller: userId }).lean(),
      Proposal.find({ seller: userId })
        .populate("targetListing", "title category askingClearancePrice")
        .sort({ createdAt: -1 })
        .lean(),
      Proposal.find({ buyer: userId })
        .populate("targetListing", "title category askingClearancePrice")
        .sort({ createdAt: -1 })
        .lean(),
      Transaction.find({ user: userId }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const completedSales = incomingProposals.filter((p) => p.status === "Completed_Handover");
    const totalCapitalRecoveredPKR = completedSales.reduce((sum, p) => {
      if (p.proposalType === "Cash_Bid") return sum + p.offeredCashAmount;
      return sum + (p.targetListing?.askingClearancePrice || 0);
    }, 0);

    const activeGatePasses = [...incomingProposals, ...outgoingProposals].filter(
      (p) => p.status === "GatePass_Active_48h"
    );

    const b2bCreditScore = computeB2BCreditProfile(req.user, totalCapitalRecoveredPKR);

    res.status(200).json({
      success: true,
      dashboard: {
        shopProfile: {
          shopName: req.user.shopName,
          role: req.user.role,
          kycStatus: req.user.kycStatus,
          hasDrugLicense: req.user.hasDrugLicense,
          walletBalance: req.user.walletBalance,
          hasFreeDealPass: req.user.hasFreeDealPass,
          completedDealsCount: req.user.completedDealsCount,
          ratingAverage: req.user.ratingAverage || 5.0,
          ratingCount: req.user.ratingCount || 0,
          loyaltyBadge: req.user.completedDealsCount >= 5 ? "Gold Trusted Seller" : "KYC Verified Shop",
          fraudStrikes: req.user.fraudStrikes,
          b2bCreditScore,
        },
        kpis: {
          totalCapitalRecoveredPKR,
          activeLotsCount: myListings.filter((l) => l.status === "Active").length,
          soldOutLotsCount: myListings.filter((l) => l.status === "Sold_Out").length,
          pendingIncomingOffersCount: incomingProposals.filter((p) => p.status === "Pending_Seller_Review").length,
          activeGatePassesCount: activeGatePasses.length,
        },
        activeGatePasses,
        recentTransactions: myTransactions,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

