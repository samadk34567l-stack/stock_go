const Proposal = require("../models/Proposal");
const handleError = require("../utils/handleError");

const computeB2BCreditProfile = (user, totalCapitalRecoveredPKR = 0) => {
  const kycBasePoints = user.kycStatus === "Approved" ? 350 : 100;
  const dealPoints = Math.min(250, (user.completedDealsCount || 0) * 35);
  const ratingAvg = user.ratingAverage || 5.0;
  const ratingPoints = Math.round((ratingAvg / 5.0) * 150);
  const volumePoints = Math.min(100, Math.round(totalCapitalRecoveredPKR / 50000) * 10);
  const complianceBonus = (user.isProWholesaler ? 25 : 0) + (user.hasDrugLicense ? 25 : 0);
  const fraudPenalty = (user.fraudStrikes || 0) * 150;

  const rawScore = kycBasePoints + dealPoints + ratingPoints + volumePoints + complianceBonus - fraudPenalty;
  const creditScore = Math.max(0, Math.min(900, rawScore));

  let institutionalTier = "Tier 3: Standard Verified Trader";
  let estimatedTradeCreditLimitPKR = 50000;

  if (user.isBanned || (user.fraudStrikes || 0) >= 2) {
    institutionalTier = "High Risk / Restricted Account";
    estimatedTradeCreditLimitPKR = 0;
  } else if (creditScore >= 750) {
    institutionalTier = "Tier 1: Prime Institutional Trader (Working Capital / BNPL Eligible)";
    estimatedTradeCreditLimitPKR = 500000;
  } else if (creditScore >= 600) {
    institutionalTier = "Tier 2: Gold Trusted Wholesale Partner";
    estimatedTradeCreditLimitPKR = 200000;
  }

  return {
    scoreOutOf900: creditScore,
    institutionalTier,
    estimatedTradeCreditLimitPKR,
    scoreBreakdown: {
      kycBasePoints,
      completedDealsPoints: dealPoints,
      trustRatingPoints: ratingPoints,
      tradeVolumePoints: volumePoints,
      complianceBonusPoints: complianceBonus,
      fraudStrikePenaltyPoints: -fraudPenalty,
    },
  };
};

exports.computeB2BCreditProfile = computeB2BCreditProfile;

exports.getB2BCreditScoreReport = async (req, res) => {
  try {
    const completedProposals = await Proposal.find({
      $or: [{ seller: req.user._id }, { buyer: req.user._id }],
      status: "Completed_Handover",
    })
      .populate("targetListing", "askingClearancePrice")
      .lean();

    const totalTradedVolumePKR = completedProposals.reduce((sum, p) => {
      if (p.proposalType === "Cash_Bid") return sum + (p.offeredCashAmount || 0);
      return sum + (p.targetListing?.askingClearancePrice || 0);
    }, 0);

    const creditProfile = computeB2BCreditProfile(req.user, totalTradedVolumePKR);

    res.status(200).json({
      success: true,
      shopName: req.user.shopName,
      totalTradedVolumePKR,
      b2bCreditProfile: creditProfile,
    });
  } catch (error) {
    handleError(res, error);
  }
};

