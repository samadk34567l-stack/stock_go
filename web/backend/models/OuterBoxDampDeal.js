const mongoose = require("mongoose");

const outerBoxDampDealSchema = new mongoose.Schema(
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
    innerProductPackagingType: {
      type: String,
      enum: [
        "Sealed_Plastic_Bottles_Jars",
        "Sealed_Metal_Tins_Cans",
        "Waterproof_Foil_Pouches_Sachets",
        "Blister_Packed_Strips",
      ],
      required: true,
    },
    outerCartonCondition: {
      type: String,
      default: "Outer Master Box Soft/Damp Due To Humidity - 100% Safe Inside Units",
      trim: true,
    },
    innerUnits100PercentIntact: {
      type: Boolean,
      default: true,
    },
    emergencyEvacuationHours: {
      type: Number,
      default: 24,
      min: 6,
      max: 72,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

outerBoxDampDealSchema.index({ city: 1, innerProductPackagingType: 1 });

module.exports =
  mongoose.models.OuterBoxDampDeal ||
  mongoose.model("OuterBoxDampDeal", outerBoxDampDealSchema);
