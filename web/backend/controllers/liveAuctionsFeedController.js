const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.getLiveWholesaleAuctions = async (req, res) => {
  try {
    const now = new Date();
    const canViewMedical = req.user && (req.user.hasDrugLicense || req.user.role === "admin");

    const filter = {
      status: "Active",
      isFlashAuction: true,
      auctionEndsAt: { $gt: now },
      availableCartons: { $gt: 0 },
    };

    if (!canViewMedical) {
      filter.category = { $ne: "Medical" };
    }

    const auctions = await Listing.find(filter)
      .populate(
        "seller",
        "city area shopCategory ratingAverage isOfficialBrandFactory corporateBrandType officialBrandTitle"
      )
      .sort({ auctionEndsAt: 1 })
      .lean();

    const formattedAuctions = auctions.map((lot) => {
      const msRemaining = Math.max(0, new Date(lot.auctionEndsAt).getTime() - now.getTime());
      const secondsRemaining = Math.floor(msRemaining / 1000);
      const hours = Math.floor(secondsRemaining / 3600);
      const minutes = Math.floor((secondsRemaining % 3600) / 60);
      const minIncrement = lot.minBidIncrementPKR || 1000;
      const hasBids = (lot.auctionBidHistory || []).length > 0 || Boolean(lot.highestBidder);

      return {
        listingId: lot._id,
        title: lot.title,
        category: lot.category,
        stockType: lot.stockType,
        conditionGrade: lot.conditionGrade,
        totalCartons: lot.totalCartons,
        availableCartons: lot.availableCartons,
        originalWholesaleValuePKR: lot.originalWholesaleValue,
        startingFloorBidPKR: lot.minFairBidFloor,
        currentHighestBidPKR: lot.highestBidPKR || lot.minFairBidFloor,
        nextMinimumRequiredBidPKR: hasBids
          ? (lot.highestBidPKR || lot.minFairBidFloor) + minIncrement
          : lot.minFairBidFloor,
        minBidIncrementPKR: minIncrement,
        totalBidsCount: (lot.auctionBidHistory || []).length,
        recentBidHistory: (lot.auctionBidHistory || []).slice(-5).reverse(),
        countdownTimer: {
          auctionEndsAt: lot.auctionEndsAt,
          secondsRemaining,
          formattedRemaining: `${hours}h ${minutes}m remaining`,
        },
        maskedSellerInfo: {
          displayTitle: lot.seller?.isOfficialBrandFactory
            ? `${lot.seller.officialBrandTitle} • ${lot.seller.city}`
            : `Verified ${lot.category} Wholesaler • ${lot.seller?.area}, ${lot.seller?.city}`,
          isOfficialBrandFactory: Boolean(lot.seller?.isOfficialBrandFactory),
          ratingAverage: lot.seller?.ratingAverage || 5.0,
        },
      };
    });

    res.status(200).json({
      success: true,
      message: "Live Wholesale B2B Auctions (Neelami Countdown Board)",
      count: formattedAuctions.length,
      liveAuctions: formattedAuctions,
    });
  } catch (error) {
    handleError(res, error);
  }
};

