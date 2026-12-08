const mongoose = require("mongoose");

const syndicatePledgeSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    pledgedCartons: {
      type: Number,
      required: true,
      min: 1,
    },
    proportionalCashPKR: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ["Active_In_Pool", "Converted_To_Accepted_Deal", "Cancelled"],
      default: "Active_In_Pool",
    },
  },
  { timestamps: true }
);

syndicatePledgeSchema.index({ listing: 1, status: 1 });
syndicatePledgeSchema.index({ buyer: 1, status: 1 });

module.exports = mongoose.models.SyndicatePledge || mongoose.model("SyndicatePledge", syndicatePledgeSchema);

