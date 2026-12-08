const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");
const { calculateDaysUntilExpiry } = require("../utils/listingHelpers");

exports.getMarketplaceFeed = async (req, res) => {
  try {
    const { category, stockType, urgencyBadge, acceptsBarter, city, flashPoolOnly, search } = req.query || {};

    // Align with evaluateStockUrgency: daysLeft = ceil((expiry - now) / 1d),
    // so the legal lock (daysLeft < 15) starts at expiry <= now + 14 days.
    // Any Active lot carrying an expiry date inside the lock is hidden,
    // whatever its stockType.
    const cutoffDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    await Listing.updateMany(
      { status: "Active", expiryDate: { $lte: cutoffDate } },
      { $set: { status: "Expired_Hidden" } }
    );

    const filter = { status: "Active", availableCartons: { $gt: 0 } };
    const canViewMedical = req.user && (req.user.hasDrugLicense || req.user.role === "admin");

    if (category) {
      if (category === "Medical" && !canViewMedical) {
        return res.status(403).json({
          success: false,
          message: "Pharma Lock: Medicine/Pharma ki lots sirf Verified Drug License wale medical stores hi dekh aur khareed sakte hain!",
        });
      }
      filter.category = category;
    } else if (!canViewMedical) {
      filter.category = { $ne: "Medical" };
    }

    if (stockType) filter.stockType = stockType;
    if (urgencyBadge) filter.urgencyBadge = urgencyBadge;
    if (acceptsBarter === "true") filter.acceptsBarter = true;
    if (flashPoolOnly === "true") filter.clearanceStage = "Stage_3_FlashPool";
    if (search && String(search).trim() !== "") {
      const safeSearch = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(safeSearch, "i");
      filter.$or = [{ title: rx }, { batchNumber: rx }, { preferredBarterNotes: rx }];
    }

    let listings = await Listing.find(filter)
      .populate(
        "seller",
        "city area shopCategory completedDealsCount role ratingAverage ratingCount isOfficialBrandFactory corporateBrandType officialBrandTitle"
      )
      .sort({ isFeaturedBoost: -1, createdAt: -1 })
      .lean();

    if (city) {
      listings = listings.filter((item) => item.seller && String(item.seller.city || "").toLowerCase() === city.toLowerCase());
    }

    const maskedFeed = listings.map((item) => {
      const daysLeft = calculateDaysUntilExpiry(item.expiryDate);
      const isGoldSeller = item.seller && item.seller.completedDealsCount >= 5;
      const isCorporate = Boolean(item.isCorporateFactoryDirect || item.seller?.isOfficialBrandFactory);

      return {
        ...item,
        daysLeftUntilExpiry: daysLeft,
        maskedSellerInfo: {
          displayTitle: isCorporate
            ? `${item.seller?.officialBrandTitle || "Official Brand / Factory Outlet"} • ${item.seller?.city || "Pakistan"}`
            : `Verified ${item.category} Shop • ${item.seller?.area || "Local"}, ${item.seller?.city || "Pakistan"}`,
          loyaltyBadge: isCorporate
            ? `Official Verified ${item.seller?.corporateBrandType || "Corporate Factory"}`
            : isGoldSeller
            ? "Gold Trusted Seller"
            : "KYC Verified Shop",
          isOfficialBrandFactory: isCorporate,
          ratingAverage: item.seller?.ratingAverage || 5.0,
          ratingCount: item.seller?.ratingCount || 0,
          contactLockedNotice: "Phone Number, WhatsApp & Exact Warehouse/Shop Address unlock after Deal Acceptance",
        },
        seller: undefined,
      };
    });

    res.status(200).json({
      success: true,
      count: maskedFeed.length,
      listings: maskedFeed,
    });
  } catch (error) {
    handleError(res, error);
  }
};
