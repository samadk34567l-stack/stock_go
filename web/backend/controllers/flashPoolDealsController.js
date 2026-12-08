const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");
const { calculateDaysUntilExpiry } = require("../utils/listingHelpers");

exports.getFlashPoolDeals = async (req, res) => {
  try {
    const canViewMedical = req.user && (req.user.hasDrugLicense || req.user.role === "admin");

    const filter = {
      status: "Active",
      availableCartons: { $gt: 0 },
      $or: [{ clearanceStage: "Stage_3_FlashPool" }, { urgencyBadge: "Critical_Red" }],
    };

    if (!canViewMedical) {
      filter.category = { $ne: "Medical" };
    }

    const lots = await Listing.find(filter)
      .populate("seller", "city area shopCategory completedDealsCount ratingAverage")
      .lean();

    const flashDeals = lots
      .map((lot) => {
        const discountPct = Math.round(
          ((lot.originalWholesaleValue - lot.askingClearancePrice) / lot.originalWholesaleValue) * 100
        );
        return {
          ...lot,
          discountPercent: discountPct,
          daysLeftUntilExpiry: calculateDaysUntilExpiry(lot.expiryDate),
          maskedSellerInfo: {
            displayTitle: `Verified ${lot.category} Shop • ${lot.seller?.area}, ${lot.seller?.city}`,
            ratingAverage: lot.seller?.ratingAverage || 5.0,
          },
          seller: undefined,
        };
      })
      .sort((a, b) => b.discountPercent - a.discountPercent);

    const totalCartonsInPool = flashDeals.reduce((sum, l) => sum + (l.availableCartons || 0), 0);

    res.status(200).json({
      success: true,
      message: "Bulk Liquidator Flash Pool (50% - 75% Off Deep Discount Lots)",
      count: flashDeals.length,
      totalUrgentLotsCount: flashDeals.length,
      totalCartonsInPool,
      flashDeals,
    });
  } catch (error) {
    handleError(res, error);
  }
};

