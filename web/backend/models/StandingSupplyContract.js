const mongoose = require("mongoose");

const standingSupplyContractSchema = new mongoose.Schema(
  {
    discountBuyerShop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    supplierShop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    category: {
      type: String,
      enum: ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"],
      required: true,
    },
    monthlyCartonsCommitment: {
      type: Number,
      required: true,
      min: 10,
    },
    monthlyBudgetPKR: {
      type: Number,
      required: true,
      min: 10000,
    },
    minRequiredDiscountPercent: {
      type: Number,
      default: 35,
      min: 15,
      max: 80,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Open_For_Supplier", "Active_Monthly_Supply", "Paused"],
      default: "Open_For_Supplier",
    },
  },
  { timestamps: true }
);

standingSupplyContractSchema.index({ category: 1, city: 1, status: 1 });

module.exports =
  mongoose.models.StandingSupplyContract ||
  mongoose.model("StandingSupplyContract", standingSupplyContractSchema);
