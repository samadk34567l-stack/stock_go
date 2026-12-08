const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    relatedListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      default: null,
    },
    relatedProposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      default: null,
    },
    alertType: {
      type: String,
      enum: [
        "Price_Drop_10Percent",
        "Buyer_Wanted_Demand",
        "Auction_Outbid_Alert",
        "Auction_Winner_Alert",
        "AI_Dynamic_Markdown",
        "Brand_Recall_Notice",
        "New_Lot",
        "Bid_Received",
        "Deal_Update",
        "Smart_Alert",
        "Referral_Reward",
      ],
      default: "Price_Drop_10Percent",
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: "Grocery_FMCG",
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    newPricePKR: {
      type: Number,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 2592000,
    },
  },
  { timestamps: false }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.models.Notification || mongoose.model("Notification", notificationSchema);

