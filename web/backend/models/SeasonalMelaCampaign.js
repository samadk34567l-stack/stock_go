const mongoose = require("mongoose");

const seasonalMelaCampaignSchema = new mongoose.Schema(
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
    seasonType: {
      type: String,
      enum: [
        "Ramzan_Eid_Bachat_Mela",
        "End_Of_Summer_Clearance",
        "End_Of_Winter_Clearance",
        "Shaadi_Festival_Bulk_Sale",
      ],
      required: true,
    },
    extraMelaDiscountPercent: {
      type: Number,
      required: true,
      min: 5,
      max: 80,
    },
    melaSpecialPricePKR: {
      type: Number,
      required: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

seasonalMelaCampaignSchema.index({ seasonType: 1, isActive: 1, city: 1 });

module.exports = mongoose.models.SeasonalMelaCampaign || mongoose.model("SeasonalMelaCampaign", seasonalMelaCampaignSchema);

