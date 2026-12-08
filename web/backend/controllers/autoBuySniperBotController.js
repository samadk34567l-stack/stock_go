const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const SniperBotRule = require("../models/SniperBotRule");
const handleError = require("../utils/handleError");
const { calculateCommissionPreview } = require("../utils/proposalHelpers");

exports.configureAutoBuySniperBot = async (req, res) => {
  try {
    if (!req.user.isProWholesaler && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "VIP SaaS Lock: 24/7 AI Auto-Buy Sniper Bot sirf Paid Pro Subscribers ke liye hai!",
      });
    }

    const { category, minDiscountPercent = 40, conditionGrade = "Grade_A_Sealed", maxBudgetPKR } = req.body || {};
    const budget = Number(maxBudgetPKR);
    if (!category || !budget || budget < 1000) {
      return res.status(400).json({
        success: false,
        message: "Sniper Bot ke liye category aur maxBudgetPKR (min PKR 1,000) dena zaroori hai!",
      });
    }

    const candidateLots = await Listing.find({
      seller: { $ne: req.user._id }, status: "Active", category, conditionGrade,
      availableCartons: { $gt: 0 }, askingClearancePrice: { $lte: budget },
    }).limit(10);

    const snipedProposals = [];
    for (const lot of candidateLots) {
      const discount = Math.round(((lot.originalWholesaleValue - lot.askingClearancePrice) / lot.originalWholesaleValue) * 100);
      if (discount < Number(minDiscountPercent)) continue;

      const alreadyBid = await Proposal.findOne({ targetListing: lot._id, buyer: req.user._id, status: "Pending_Seller_Review" });
      if (alreadyBid) continue;

      const sellerUser = await User.findById(lot.seller);
      const feePreview = calculateCommissionPreview(lot.askingClearancePrice, sellerUser, req.user);
      const autoProposal = await Proposal.create({
        targetListing: lot._id, seller: lot.seller, buyer: req.user._id,
        proposalType: "Cash_Bid", isAutoSniperBid: true, requestedCartons: lot.availableCartons,
        offeredCashAmount: lot.askingClearancePrice, platformCommissionTotal: feePreview.platformCommissionTotal,
        status: "Pending_Seller_Review",
      });
      snipedProposals.push(autoProposal);
    }

    const savedRule = await SniperBotRule.create({
      subscriber: req.user._id, category, minDiscountPercent: Number(minDiscountPercent),
      conditionGrade, maxBudgetPKR: budget, isActive: true, triggeredDealsCount: snipedProposals.length,
    });

    req.user.autoBuySniperRules = req.user.autoBuySniperRules || [];
    req.user.autoBuySniperRules.push({
      category, minDiscountPercent: Number(minDiscountPercent), conditionGrade,
      maxBudgetPKR: budget, isActive: true, triggeredDealsCount: snipedProposals.length, createdAt: savedRule.createdAt,
    });
    await req.user.save();

    res.status(201).json({
      success: true,
      message: `🤖 AI Auto-Buy Sniper Bot active ho gaya! Bot ne foran ${snipedProposals.length} matching high-discount lots par aap ki taraf se Cash Bid laga di hai!`,
      activeRule: savedRule,
      instantSnipedBidsCount: snipedProposals.length,
      snipedProposals,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMySniperBotStatus = async (req, res) => {
  try {
    const [rulesDocs, autoSnipedDeals] = await Promise.all([
      SniperBotRule.find({ subscriber: req.user._id }).sort({ createdAt: -1 }).lean(),
      Proposal.find({ buyer: req.user._id, isAutoSniperBid: true })
        .populate("targetListing", "title category askingClearancePrice originalWholesaleValue totalCartons")
        .sort({ createdAt: -1 }).lean(),
    ]);

    const rules = rulesDocs.length > 0 ? rulesDocs : req.user.autoBuySniperRules || [];
    res.status(200).json({
      success: true, activeRulesCount: rules.length, sniperRules: rules,
      autoSnipedDealsCount: autoSnipedDeals.length, autoSnipedDeals,
    });
  } catch (error) {
    handleError(res, error);
  }
};
