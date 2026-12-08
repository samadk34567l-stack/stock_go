const mongoose = require("mongoose");

const godamSafaiPalletSchema = new mongoose.Schema(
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
    palletTitle: {
      type: String,
      required: true,
      trim: true,
    },
    totalMixedCartons: {
      type: Number,
      required: true,
      min: 2,
    },
    manifestItems: [
      {
        itemName: { type: String, required: true, trim: true },
        cartonsCount: { type: Number, required: true, min: 1 },
        estimatedRetailValuePKR: { type: Number, required: true, min: 1 },
      },
    ],
    combinedOriginalValuePKR: {
      type: Number,
      required: true,
      min: 1,
    },
    flatGodamSafaiPricePKR: {
      type: Number,
      required: true,
      min: 1,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

godamSafaiPalletSchema.index({ city: 1, flatGodamSafaiPricePKR: 1 });

module.exports =
  mongoose.models.GodamSafaiPallet ||
  mongoose.model("GodamSafaiPallet", godamSafaiPalletSchema);
