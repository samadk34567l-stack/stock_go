const mongoose = require("mongoose");

const autoBidSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
    bidder: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    maxBidPKR: { type: Number, required: true, min: 1 },
    incrementPKR: { type: Number, default: 1000, min: 100 },
    isActive: { type: Boolean, default: true },
    lastAutoBidPKR: { type: Number, default: 0, min: 0 },
    triggeredCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

autoBidSchema.index({ listing: 1, bidder: 1 }, { unique: true });
autoBidSchema.index({ listing: 1, isActive: 1, maxBidPKR: -1 });

module.exports = mongoose.models.AutoBid || mongoose.model("AutoBid", autoBidSchema);
