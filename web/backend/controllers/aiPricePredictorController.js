const User = require("../models/User");
const handleError = require("../utils/handleError");
const { calculateFairBidFloor, calculateDaysUntilExpiry } = require("../utils/listingHelpers");

exports.predictFairClearancePrice = async (req, res) => {
  try {
    const {
      category,
      stockType,
      conditionGrade,
      originalWholesaleValue,
      expiryDate,
      city,
    } = req.body || {};

    const origVal = Number(originalWholesaleValue);
    if (!category || !stockType || !Number.isFinite(origVal) || origVal <= 0) {
      return res.status(400).json({
        success: false,
        message: "category, stockType aur originalWholesaleValue dena zaroori hai!",
      });
    }

    let recommendedDiscountPct = 25;
    let daysUntilExpiry = null;

    if (stockType === "Near_Expiry" && expiryDate) {
      daysUntilExpiry = calculateDaysUntilExpiry(expiryDate);
      if (daysUntilExpiry <= 20) recommendedDiscountPct = 60;
      else if (daysUntilExpiry <= 30) recommendedDiscountPct = 48;
      else if (daysUntilExpiry <= 60) recommendedDiscountPct = 35;
      else recommendedDiscountPct = 25;
    } else if (stockType === "Factory_Damaged_Seconds" || stockType === "Ecommerce_Return_Stock") {
      recommendedDiscountPct = 40;
    } else {
      recommendedDiscountPct = 28;
    }

    if (conditionGrade === "Grade_B_Minor_Box_Damage") recommendedDiscountPct += 8;
    else if (conditionGrade === "Grade_C_Factory_Defect_OpenBox") recommendedDiscountPct += 15;

    recommendedDiscountPct = Math.min(75, Math.max(15, recommendedDiscountPct));

    const recommendedBalancedPricePKR = Math.round(origVal * (1 - recommendedDiscountPct / 100));
    const recommendedFastSalePricePKR = Math.round(origVal * (1 - Math.min(80, recommendedDiscountPct + 10) / 100));
    const recommendedBarterValuationPKR = Math.round(origVal * (1 - Math.max(10, recommendedDiscountPct - 10) / 100));
    const minimum80PercentBidFloorPKR = calculateFairBidFloor(recommendedBalancedPricePKR);

    const activeBuyersInCategory = await User.countDocuments({
      shopCategory: category,
      kycStatus: "Approved",
      isBanned: false,
      ...(city ? { city } : {}),
    });

    const demandHeatScore =
      activeBuyersInCategory >= 10
        ? "Very High (Fast 24h Liquidity)"
        : activeBuyersInCategory >= 3
        ? "High (48h - 72h Turnover)"
        : "Moderate (Recommend Enabling Smart Barter + Auto-Price Decay)";

    res.status(200).json({
      success: true,
      priceIntelligence: {
        category,
        stockType,
        conditionGrade: conditionGrade || "Grade_A_Sealed",
        daysUntilExpiry,
        originalWholesaleValuePKR: origVal,
        recommendedDiscountPercentage: recommendedDiscountPct,
        recommendedBalancedPricePKR,
        recommendedFastSale48hPricePKR: recommendedFastSalePricePKR,
        recommendedBarterSwapValuationPKR: recommendedBarterValuationPKR,
        protected80PercentCashBidFloorPKR: minimum80PercentBidFloorPKR,
        marketLiquiditySignals: {
          verifiedCategoryTradersInCity: activeBuyersInCategory,
          demandHeatScore,
        },
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

