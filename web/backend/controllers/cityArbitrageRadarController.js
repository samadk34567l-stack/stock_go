const Listing = require("../models/Listing");
const User = require("../models/User");
const handleError = require("../utils/handleError");

exports.getCityToCityArbitrageRadar = async (req, res) => {
  try {
    const { category } = req.query || {};
    const isPaidPro = Boolean(req.user && (req.user.isProWholesaler || req.user.role === "admin"));

    const listingFilter = { status: "Active", availableCartons: { $gt: 0 } };
    if (category) listingFilter.category = category;

    const [activeLots, demandUsers] = await Promise.all([
      Listing.find(listingFilter).populate("seller", "city area shopCategory ratingAverage").limit(50).lean(),
      User.find({ "wantedStockRequests.0": { $exists: true }, isBanned: false })
        .select("city area shopCategory ratingAverage wantedStockRequests")
        .limit(50)
        .lean(),
    ]);

    const openDemands = [];
    for (const u of demandUsers) {
      for (const w of u.wantedStockRequests || []) {
        if (w.status === "Open" && (!category || w.category === category)) {
          openDemands.push({ ...w, buyerCity: w.city || u.city, buyerArea: w.area || u.area, buyerRating: u.ratingAverage || 5.0 });
        }
      }
    }

    const arbitrageOpportunities = [];

    for (const lot of activeLots) {
      const supplyCity = lot.seller?.city || "Karachi";
      const supplyPerCartonPKR = Math.round(lot.askingClearancePrice / (lot.totalCartons || 1));
      const wholesalePerCartonPKR = Math.round(lot.originalWholesaleValue / (lot.totalCartons || 1));

      const matchedDemand = openDemands.find(
        (d) => d.category === lot.category && Math.round(d.maxBudgetPKR / (d.neededCartons || 1)) > supplyPerCartonPKR
      );

      const targetCity = matchedDemand ? matchedDemand.buyerCity : supplyCity === "Karachi" ? "Lahore / Peshawar" : "Karachi / Multan";
      const targetBuyerPricePKR = matchedDemand
        ? Math.round((matchedDemand.maxBudgetPKR / (matchedDemand.neededCartons || 1)) * lot.availableCartons)
        : Math.round(lot.originalWholesaleValue * 0.85);

      const estimatedFreightPKR = supplyCity.toLowerCase() === String(targetCity).toLowerCase() ? 2500 : 8500;
      const netArbitrageProfitPKR = targetBuyerPricePKR - lot.askingClearancePrice - estimatedFreightPKR;
      const netRoiPercent = Math.round((netArbitrageProfitPKR / lot.askingClearancePrice) * 100);

      if (netArbitrageProfitPKR > 0) {
        arbitrageOpportunities.push({
          supplyListingId: isPaidPro ? lot._id : "🔒 PRO_SUBSCRIBER_ONLY",
          productTitle: lot.title,
          category: lot.category,
          availableCartons: lot.availableCartons,
          buyFromCity: `${lot.seller?.area || "Wholesale Market"}, ${supplyCity}`,
          sellToTargetCity: targetCity,
          buyClearancePricePKR: lot.askingClearancePrice,
          supplyPerCartonPKR,
          marketWholesalePerCartonPKR: wholesalePerCartonPKR,
          targetResaleOrBuyerDemandPKR: targetBuyerPricePKR,
          estimatedInterCityFreightPKR: estimatedFreightPKR,
          estimatedNetArbitrageProfitPKR: netArbitrageProfitPKR,
          netArbitrageRoiPercent: `${netRoiPercent}%`,
          hasVerifiedWaitingBuyerDemand: Boolean(matchedDemand),
          arbitrageActionPitch: `Buy in ${supplyCity} at PKR ${lot.askingClearancePrice} -> Supply to ${targetCity} for PKR ${targetBuyerPricePKR} (Est. Net Profit: PKR ${netArbitrageProfitPKR} after PKR ${estimatedFreightPKR} freight).`,
        });
      }
    }

    arbitrageOpportunities.sort((a, b) => b.estimatedNetArbitrageProfitPKR - a.estimatedNetArbitrageProfitPKR);

    res.status(200).json({
      success: true,
      isPaidSubscriberView: isPaidPro,
      totalArbitrageSpreadsFound: arbitrageOpportunities.length,
      arbitrageRadar: arbitrageOpportunities.slice(0, 20),
    });
  } catch (error) {
    handleError(res, error);
  }
};

