const mongoose = require("mongoose");

const exportLeftoverLotSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      unique: true,
    },
    factorySeller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    industrialZone: {
      type: String,
      enum: [
        "Karachi_SITE_Area",
        "Korangi_Landhi_Export_Zone",
        "FB_Area_New_Karachi",
        "Faisalabad_Textile_City",
        "Sialkot_Export_Zone",
        "Lahore_Sundar_Industrial",
      ],
      required: true,
    },
    surplusClassification: {
      type: String,
      enum: ["Fresh_Export_Overrun_A_Grade", "Label_Cut_Brand_Surplus", "Minor_Stitching_B_Pair"],
      default: "Fresh_Export_Overrun_A_Grade",
    },
    sizeAssortmentRatio: {
      type: String,
      default: "S:2, M:4, L:4, XL:2 per Dozen",
      trim: true,
    },
    fabricGsmOrMaterialSpec: {
      type: String,
      default: "100% Export Combed Cotton",
      trim: true,
    },
  },
  { timestamps: true }
);

exportLeftoverLotSchema.index({ industrialZone: 1, surplusClassification: 1 });

module.exports =
  mongoose.models.ExportLeftoverLot ||
  mongoose.model("ExportLeftoverLot", exportLeftoverLotSchema);
