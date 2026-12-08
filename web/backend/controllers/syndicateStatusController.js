const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.getSyndicatePoolStatus = async (req, res) => {
  try {
    const { id } = req.params || {};
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }

    const listing = await Listing.findById(id)
      .populate("syndicatePledges.buyer", "city area shopCategory ratingAverage")
      .lean();

    if (!listing) {
      return res.status(404).json({ success: false, message: "Lot nahi mili!" });
    }

    const pledges = (listing.syndicatePledges || []).map((p, idx) => ({
      participantNumber: idx + 1,
      maskedBuyer: `Verified ${p.buyer?.shopCategory || "Wholesale"} Buyer • ${p.buyer?.area || "Local"}, ${p.buyer?.city || ""}`,
      pledgedCartons: p.pledgedCartons,
      proportionalCashPKR: p.proportionalCashPKR,
      pledgedAt: p.createdAt,
    }));

    const totalPledgedCartons = pledges.reduce((s, p) => s + p.pledgedCartons, 0);

    res.status(200).json({
      success: true,
      syndicatePool: {
        listingId: listing._id,
        title: listing.title,
        availableCartons: listing.availableCartons,
        totalPledgedCartons,
        remainingCartonsNeeded: Math.max(0, listing.availableCartons - totalPledgedCartons),
        poolFillPercentage:
          listing.availableCartons > 0
            ? Math.round((totalPledgedCartons / listing.availableCartons) * 100)
            : 0,
        participantsCount: pledges.length,
        pledges,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

