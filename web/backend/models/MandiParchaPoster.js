const mongoose = require("mongoose");

const mandiParchaPosterSchema = new mongoose.Schema(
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
    stockgoLotCode: {
      type: String,
      required: true,
      unique: true,
    },
    headlineBannerText: {
      type: String,
      required: true,
      trim: true,
    },
    whatsappReadyMessageText: {
      type: String,
      required: true,
      trim: true,
    },
    discountHighlightPercent: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { timestamps: true }
);

mandiParchaPosterSchema.index({ seller: 1, createdAt: -1 });

module.exports =
  mongoose.models.MandiParchaPoster ||
  mongoose.model("MandiParchaPoster", mandiParchaPosterSchema);
