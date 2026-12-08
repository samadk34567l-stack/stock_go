const mongoose = require("mongoose");

const mandiRateCalculatorSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      unique: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    unitsPerCarton: {
      type: Number,
      required: true,
      min: 1,
    },
    marketWholesalePerCartonPKR: {
      type: Number,
      required: true,
      min: 1,
    },
    stockgoClearancePerCartonPKR: {
      type: Number,
      required: true,
      min: 1,
    },
    printedRetailMrpPerUnitPKR: {
      type: Number,
      required: true,
      min: 1,
    },
    dukandarNetProfitPerCartonPKR: {
      type: Number,
      required: true,
      min: 0,
    },
    dukandarRoiPercent: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { timestamps: true }
);

mandiRateCalculatorSchema.index({ dukandarRoiPercent: -1, createdAt: -1 });

module.exports =
  mongoose.models.MandiRateCalculator ||
  mongoose.model("MandiRateCalculator", mandiRateCalculatorSchema);

