const mongoose = require("mongoose");

const auctionBidSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    maskedBidderTitle: {
      type: String,
      required: true,
      trim: true,
    },
    bidAmountPKR: {
      type: Number,
      required: true,
      min: 1,
    },
    triggeredAntiSnipingExtension: {
      type: Boolean,
      default: false,
    },
    isWinningBid: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

auctionBidSchema.index({ listing: 1, bidAmountPKR: -1, createdAt: -1 });
auctionBidSchema.index({ bidder: 1, createdAt: -1 });

module.exports = mongoose.models.AuctionBid || mongoose.model("AuctionBid", auctionBidSchema);

