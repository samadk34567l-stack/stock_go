const mongoose = require("mongoose");

const shopRatingReviewSchema = new mongoose.Schema(
  {
    proposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewedShop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewerRole: {
      type: String,
      enum: ["Buyer", "Seller"],
      required: true,
    },
    stars: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    reviewNote: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

shopRatingReviewSchema.index({ reviewedShop: 1, createdAt: -1 });
shopRatingReviewSchema.index({ proposal: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.models.ShopRatingReview || mongoose.model("ShopRatingReview", shopRatingReviewSchema);

