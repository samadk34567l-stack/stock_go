const mongoose = require("mongoose");

const bonusCartonSchemeSchema = new mongoose.Schema(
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
    schemeTitle: {
      type: String,
      required: true,
      trim: true,
    },
    buyCartonsQty: {
      type: Number,
      required: true,
      min: 2,
    },
    freeBonusCartonsQty: {
      type: Number,
      required: true,
      min: 1,
    },
    extraCashRebatePKR: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

bonusCartonSchemeSchema.index({ isActive: 1, freeBonusCartonsQty: -1 });

module.exports =
  mongoose.models.BonusCartonScheme ||
  mongoose.model("BonusCartonScheme", bonusCartonSchemeSchema);

