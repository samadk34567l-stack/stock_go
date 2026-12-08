const mongoose = require("mongoose");

const bazaarPickupWindowSchema = new mongoose.Schema(
  {
    proposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      required: true,
      unique: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    bazaarZone: {
      type: String,
      enum: [
        "Jodia_Bazaar_Karachi",
        "Bolton_KatchiGali_Karachi",
        "Shah_Alam_Akbari_Lahore",
        "Raja_Bazaar_Rawalpindi",
        "Karkhano_Market_Peshawar",
        "Open_Industrial_Godam",
      ],
      required: true,
    },
    allowedPickupSlot: {
      type: String,
      enum: [
        "Morning_Suzuki_7AM_To_11AM",
        "Afternoon_Rickshaw_Only",
        "Night_HeavyTruck_11PM_To_6AM",
        "Anytime_Wide_Road_Godam",
      ],
      default: "Morning_Suzuki_7AM_To_11AM",
    },
    requiresHathThelaToMainRoad: {
      type: Boolean,
      default: true,
    },
    mazdoorThelaPerCartonPKR: {
      type: Number,
      default: 20,
      min: 0,
    },
    totalEstimatedMazdooriPKR: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { timestamps: true }
);

bazaarPickupWindowSchema.index({ bazaarZone: 1, allowedPickupSlot: 1 });

module.exports =
  mongoose.models.BazaarPickupWindow ||
  mongoose.model("BazaarPickupWindow", bazaarPickupWindowSchema);
