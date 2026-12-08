const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.getBarterMatches = async (req, res) => {
  try {
    const myListing = await Listing.findOne({ _id: req.params.id, seller: req.user._id });
    if (!myListing) {
      return res.status(404).json({ success: false, message: "Aap ki yeh lot nahi mili!" });
    }

    const candidates = await Listing.find({
      _id: { $ne: myListing._id },
      seller: { $ne: req.user._id },
      status: "Active",
      acceptsBarter: true,
      availableCartons: { $gt: 0 },
    })
      .populate("seller", "city area shopCategory completedDealsCount")
      .lean();

    const matches = candidates.map((lot) => {
      const cashDiff = myListing.askingClearancePrice - lot.askingClearancePrice;
      return {
        ...lot,
        barterMathPreview: {
          yourLotPrice: myListing.askingClearancePrice,
          theirLotPrice: lot.askingClearancePrice,
          topUpCashDifference: cashDiff,
          settlementNote:
            cashDiff > 0
              ? `Saamne wala dukandar aap ko maal ke sath PKR ${cashDiff} cash dega`
              : cashDiff < 0
              ? `Aap ko apne maal ke sath PKR ${Math.abs(cashDiff)} top-up cash dena hoga`
              : "Barabar ki Barter Deal (Zero Cash Top-Up)",
        },
        maskedSellerInfo: {
          displayTitle: `Verified ${lot.category} Shop • ${lot.seller?.area}, ${lot.seller?.city}`,
        },
        seller: undefined,
      };
    });

    res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    handleError(res, error);
  }
};

