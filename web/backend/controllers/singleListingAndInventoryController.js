const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");
const { calculateDaysUntilExpiry, isExpiryInsideLegalLock } = require("../utils/listingHelpers");

exports.getSingleListing = async (req, res) => {
  try {
    const listing = await Listing.findByIdAndUpdate(req.params.id, { $inc: { viewsCount: 1 } }, { new: true })
      .populate("seller", "city area shopCategory completedDealsCount isOfficialBrandFactory officialBrandTitle")
      .lean();

    if (!listing || listing.status === "Expired_Hidden" || isExpiryInsideLegalLock(listing.expiryDate)) {
      return res.status(404).json({
        success: false,
        message: "Yeh lot mojood nahi hai ya 15-day safety cutoff ki wajah se hata di gayi hai!",
      });
    }

    const canViewMedical = req.user && (req.user.hasDrugLicense || req.user.role === "admin");
    if (listing.category === "Medical" && !canViewMedical) {
      return res.status(403).json({
        success: false,
        message: "Pharma Lock: Medicine/Pharma ki lot sirf Verified Drug License wale medical store hi dekh sakte hain!",
      });
    }

    const daysLeft = calculateDaysUntilExpiry(listing.expiryDate);

    res.status(200).json({
      success: true,
      listing: {
        ...listing,
        daysLeftUntilExpiry: daysLeft,
        maskedSellerInfo: {
          displayTitle: listing.seller?.isOfficialBrandFactory
            ? `${listing.seller.officialBrandTitle || "Official Brand / Factory Outlet"} • ${listing.seller.city || "Pakistan"}`
            : `Verified ${listing.category} Shop in ${listing.seller?.area || "Local"}, ${listing.seller?.city || "Pakistan"}`,
          completedDeals: listing.seller?.completedDealsCount || 0,
          pickupRule: "Ex-Shop Buyer Self-Pickup (48h Gate-Pass Inspection)",
        },
        inDriveQuickBidButtons: {
          askingPrice: listing.askingClearancePrice,
          bidMinus5Percent: Math.round(listing.askingClearancePrice * 0.95),
          bidMinus10Percent: Math.round(listing.askingClearancePrice * 0.90),
          bidMinus15Percent: Math.round(listing.askingClearancePrice * 0.85),
          bidMinus20PercentFloorLock: listing.minFairBidFloor,
        },
        seller: undefined,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMyListings = async (req, res) => {
  try {
    const myLots = await Listing.find({ seller: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: myLots.length,
      listings: myLots,
    });
  } catch (error) {
    handleError(res, error);
  }
};

