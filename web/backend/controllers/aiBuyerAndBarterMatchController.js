const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const User = require("../models/User");
const Proposal = require("../models/Proposal");
const handleError = require("../utils/handleError");

exports.getAIBarterAndBuyerRecommendations = async (req, res) => {
  try {
    const { id } = req.params || {};
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }
    const myListing = await Listing.findOne({ _id: id, seller: req.user._id }).lean();
    if (!myListing) return res.status(404).json({ success: false, message: "Aap ki yeh lot nahi mili!" });

    const [matchingBuyers, barterLots, pastCategoryProposals] = await Promise.all([
      User.find({
        _id: { $ne: req.user._id }, kycStatus: "Approved", isBanned: false,
        $or: [{ shopCategory: myListing.category }, { "wantedStockRequests.category": myListing.category }],
      }).select("shopCategory city area completedDealsCount ratingAverage wantedStockRequests").limit(20).lean(),
      Listing.find({
        _id: { $ne: myListing._id }, seller: { $ne: req.user._id }, status: "Active", acceptsBarter: true, availableCartons: { $gt: 0 },
      }).populate("seller", "city area shopCategory completedDealsCount ratingAverage").limit(25).lean(),
      Proposal.find({ status: "Completed_Handover" }).select("buyer seller").limit(50).lean(),
    ]);

    const activeBuyerIds = new Set(pastCategoryProposals.map((p) => String(p.buyer)));
    const buyerDemandMatches = matchingBuyers
      .map((buyer) => {
        let score = 55;
        const reasons = [];
        if (buyer.city && buyer.city.toLowerCase() === (req.user.city || "").toLowerCase()) {
          score += 18;
          reasons.push(`Same City (${buyer.city})`);
        }
        if (buyer.shopCategory === myListing.category) {
          score += 12;
          reasons.push(`Direct ${myListing.category} Specialist`);
        }
        const matchingWanted = (buyer.wantedStockRequests || []).find((w) => w.status === "Open" && w.category === myListing.category);
        if (matchingWanted) {
          score += 20;
          reasons.push(`Active Demand Posted for '${matchingWanted.title}'`);
        }
        if (activeBuyerIds.has(String(buyer._id))) {
          score += 8;
          reasons.push("Proven Past Deal Closer");
        }
        const finalConfidence = Math.min(99, score);
        return {
          aiMatchConfidence: `${finalConfidence}%`,
          numericConfidence: finalConfidence,
          maskedBuyerBadge: `Verified ${buyer.shopCategory} Trader • ${buyer.area}, ${buyer.city}`,
          buyerTrustRating: buyer.ratingAverage || 5.0,
          completedDealsCount: buyer.completedDealsCount || 0,
          matchingDemandRequest: matchingWanted || null,
          aiRecommendationPitch: `AI Insight (${finalConfidence}% Match): ${reasons.join(" + ")}.`,
        };
      })
      .sort((a, b) => b.numericConfidence - a.numericConfidence);

    const aiBarterSuggestions = barterLots
      .map((lot) => {
        const priceRatio = Math.min(myListing.askingClearancePrice, lot.askingClearancePrice) / Math.max(myListing.askingClearancePrice, lot.askingClearancePrice);
        let confidence = Math.round(priceRatio * 70) + (lot.seller?.city === req.user.city ? 20 : 0) + (lot.category !== myListing.category ? 8 : 0);
        confidence = Math.min(98, Math.max(40, confidence));
        return {
          aiMatchConfidence: `${confidence}%`,
          numericConfidence: confidence,
          candidateListingId: lot._id,
          title: lot.title,
          category: lot.category,
          availableCartons: lot.availableCartons,
          askingClearancePricePKR: lot.askingClearancePrice,
          topUpCashDifferencePKR: myListing.askingClearancePrice - lot.askingClearancePrice,
          maskedCounterparty: `Verified ${lot.seller?.shopCategory || lot.category} Shop • ${lot.seller?.area}, ${lot.seller?.city}`,
        };
      })
      .sort((a, b) => b.numericConfidence - a.numericConfidence)
      .slice(0, 10);

    res.status(200).json({
      success: true,
      listingTitle: myListing.title,
      aiBuyerDemandRecommendations: buyerDemandMatches.slice(0, 10),
      aiSmartBarterRecommendations: aiBarterSuggestions,
    });
  } catch (error) {
    handleError(res, error);
  }
};
