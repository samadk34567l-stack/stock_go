const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.startFlashAuction24h = async (req, res) => {
  try {
    const { id } = req.params || {};
    const { durationHours, minBidIncrementPKR } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }

    const listing = await Listing.findOne({ _id: id, seller: req.user._id });
    if (!listing || listing.status !== "Active") {
      return res.status(404).json({ success: false, message: "Aap ki active lot nahi mili!" });
    }

    const hours = durationHours !== undefined ? Math.min(72, Math.max(1, Number(durationHours))) : 24;
    const increment = minBidIncrementPKR !== undefined ? Math.max(100, Number(minBidIncrementPKR)) : 1000;

    listing.isFlashAuction = true;
    listing.minBidIncrementPKR = increment;
    listing.auctionEndsAt = new Date(Date.now() + hours * 60 * 60 * 1000);
    if (!listing.highestBidPKR || listing.highestBidPKR < listing.minFairBidFloor) {
      listing.highestBidPKR = listing.minFairBidFloor;
    }

    await listing.save();

    res.status(200).json({
      success: true,
      message: `Wholesale B2B Neelami (${hours}-Hour Live Countdown Auction) shuru ho gayi! Starting Floor Bid: PKR ${listing.minFairBidFloor} (Min Increment: PKR ${increment}).`,
      auctionDetails: {
        listingId: listing._id,
        isFlashAuction: listing.isFlashAuction,
        durationHours: hours,
        auctionEndsAt: listing.auctionEndsAt,
        startingFloorBidPKR: listing.minFairBidFloor,
        minBidIncrementPKR: listing.minBidIncrementPKR,
        currentHighestBidPKR: listing.highestBidPKR,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

