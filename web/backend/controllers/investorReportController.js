const User = require("../models/User");
const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");

exports.getInvestorReport = async (req, res) => {
  try {
    const [allUsers, allListings, completedProposals, revenueTransactions] = await Promise.all([
      User.find({ role: { $ne: "admin" } }).lean(),
      Listing.find().lean(),
      Proposal.find({ status: "Completed_Handover" })
        .populate("targetListing", "category originalWholesaleValue askingClearancePrice totalCartons")
        .lean(),
      Transaction.find({
        type: { $in: ["Deal_Unlock_Fee", "Featured_Boost_Fee", "Pro_Subscription_Fee"] },
        status: "Approved_Completed",
      }).lean(),
    ]);

    const categoryBreakdown = {};
    let totalCashDeals = 0;
    let totalBarterDeals = 0;
    let totalGMVRecoveredPKR = 0;
    let totalCartonsRescued = 0;

    for (const deal of completedProposals) {
      const cat = deal.targetListing?.category || "Other";
      if (!categoryBreakdown[cat]) {
        categoryBreakdown[cat] = { dealsCount: 0, cartonsRescued: 0, gmvRecoveredPKR: 0 };
      }
      const dealValue =
        deal.proposalType === "Cash_Bid"
          ? deal.offeredCashAmount || 0
          : deal.targetListing?.askingClearancePrice || 0;

      categoryBreakdown[cat].dealsCount += 1;
      categoryBreakdown[cat].cartonsRescued += deal.requestedCartons || 0;
      categoryBreakdown[cat].gmvRecoveredPKR += dealValue;
      if (deal.proposalType === "Barter_Swap") totalBarterDeals += 1;
      else totalCashDeals += 1;
      totalGMVRecoveredPKR += dealValue;
      totalCartonsRescued += deal.requestedCartons || 0;
    }

    const totalRevenuePKR = revenueTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
    const activeProSubscribers = allUsers.filter((u) => u.isProWholesaler).length;
    const mrrPKR = activeProSubscribers * 3000;
    const referredSignupsCount = allUsers.filter((u) => Boolean(u.referredBy)).length;
    const activeWantedRequestsCount = allUsers.reduce(
      (sum, u) => sum + (u.wantedStockRequests ? u.wantedStockRequests.filter((w) => w.status === "Open").length : 0),
      0
    );
    const estimatedWastePreventedKg = totalCartonsRescued * 12;

    res.status(200).json({
      success: true,
      generatedAt: new Date().toISOString(),
      investorAuditReport: {
        unitEconomicsAndRevenue: {
          totalPlatformRevenuePKR: totalRevenuePKR,
          totalGMVRecoveredPKR,
          monthlyRecurringRevenuePKR: mrrPKR,
          annualRunRateFromSubscriptionsPKR: mrrPKR * 12,
          activeProWholesalersCount: activeProSubscribers,
        },
        liquidityAndTradeMix: {
          totalCompletedDeals: completedProposals.length,
          cashBidsCompleted: totalCashDeals,
          smartBarterSwapsCompleted: totalBarterDeals,
          barterSharePercentage:
            completedProposals.length > 0 ? Math.round((totalBarterDeals / completedProposals.length) * 100) : 0,
          activeSupplyListingsCount: allListings.filter((l) => l.status === "Active").length,
          activeBuyerDemandRequestsCount: activeWantedRequestsCount,
        },
        viralGrowthAndRetention: {
          totalRegisteredShops: allUsers.length,
          verifiedActiveShops: allUsers.filter((u) => u.kycStatus === "Approved").length,
          zeroCACReferralSignups: referredSignupsCount,
          goldLoyaltySellersCount: allUsers.filter((u) => (u.completedDealsCount || 0) >= 5).length,
        },
        esgAndSustainabilityImpact: {
          totalCartonsSavedFromLandfill: totalCartonsRescued,
          estimatedCommercialWastePreventedKg: estimatedWastePreventedKg,
          estimatedCO2FootprintSavedKg: Math.round(estimatedWastePreventedKg * 2.5),
        },
        categoryPerformance: categoryBreakdown,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};
