const Listing = require("../models/Listing");
const User = require("../models/User");
const handleError = require("../utils/handleError");

exports.getCorporateAndFactoryOutletFeed = async (req, res) => {
  try {
    const { category, stockType, city } = req.query || {};
    const canViewMedical = req.user && (req.user.hasDrugLicense || req.user.role === "admin");

    const corporateSellers = await User.find({
      $or: [{ isOfficialBrandFactory: true }, { role: "corporate_brand_factory" }],
      isBanned: false,
    })
      .select("_id")
      .lean();

    const corporateSellerIds = corporateSellers.map((u) => u._id);

    const filter = {
      status: "Active",
      availableCartons: { $gt: 0 },
      $or: [
        { isCorporateFactoryDirect: true },
        { seller: { $in: corporateSellerIds } },
        { stockType: { $in: ["Factory_Damaged_Seconds", "Ecommerce_Return_Stock"] } },
      ],
    };

    if (category) {
      if (category === "Medical" && !canViewMedical) {
        return res.status(403).json({
          success: false,
          message: "Pharma Lock: Medicine lots dekhne ke liye Drug License zaroori hai!",
        });
      }
      filter.category = category;
    } else if (!canViewMedical) {
      filter.category = { $ne: "Medical" };
    }

    if (stockType) filter.stockType = stockType;

    let lots = await Listing.find(filter)
      .populate(
        "seller",
        "shopName city area shopCategory ratingAverage isOfficialBrandFactory corporateBrandType officialBrandTitle"
      )
      .sort({ createdAt: -1 })
      .lean();

    if (city) {
      lots = lots.filter((l) => l.seller && l.seller.city.toLowerCase() === city.toLowerCase());
    }

    const formattedLots = lots.map((lot) => {
      const discountPercentage = Math.round(
        ((lot.originalWholesaleValue - lot.askingClearancePrice) / lot.originalWholesaleValue) * 100
      );

      return {
        ...lot,
        discountPercentage,
        corporateOutletBadge: {
          officialBrandTitle:
            lot.seller?.officialBrandTitle ||
            `${lot.seller?.shopName || "Verified Factory"} (Corporate Clearance Hub)`,
          corporateBrandType: lot.seller?.corporateBrandType || "Local_Manufacturing_Factory",
          city: lot.seller?.city,
          ratingAverage: lot.seller?.ratingAverage || 5.0,
          antiBypassWarehouseNotice:
            "Official Corporate / Factory Warehouse visit gate-pass deal accept ke baad khulta hai; product cash buyer spot par dega",
        },
        seller: undefined,
      };
    });

    res.status(200).json({
      success: true,
      message:
        "Official Corporate Brands, E-Commerce Returns (Daraz-Style) & Local Factory Direct Liquidation Portal",
      count: formattedLots.length,
      corporateFactoryLots: formattedLots,
    });
  } catch (error) {
    handleError(res, error);
  }
};

