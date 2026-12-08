const mongoose = require("mongoose");

const wantedDemandSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"],
      required: true,
    },
    neededCartons: {
      type: Number,
      required: true,
      min: 1,
    },
    maxBudgetPKR: {
      type: Number,
      required: true,
      min: 1,
    },
    acceptsNearExpiry: {
      type: Boolean,
      default: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    area: {
      type: String,
      required: true,
      trim: true,
    },
    notifiedSellersCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["Open", "Fulfilled", "Closed"],
      default: "Open",
    },
  },
  { timestamps: true }
);

wantedDemandSchema.index({ status: 1, category: 1, city: 1, createdAt: -1 });
wantedDemandSchema.index({ buyer: 1, status: 1 });
wantedDemandSchema.index({ title: "text", city: "text", area: "text" });

module.exports = mongoose.models.WantedDemand || mongoose.model("WantedDemand", wantedDemandSchema);
