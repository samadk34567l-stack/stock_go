const mongoose = require("mongoose");

const transitTakafulCoverSchema = new mongoose.Schema(
  {
    proposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      required: true,
      unique: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    insuredCargoValuePKR: {
      type: Number,
      required: true,
      min: 1,
    },
    takafulFeePKR: {
      type: Number,
      required: true,
      min: 50,
    },
    coveredRisks: {
      type: String,
      default: "Rain_Water_Damage, Road_Accident, Transit_Pilferage",
    },
    policySerialNumber: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ["Active_In_Transit", "Safe_Delivery_Closed", "Claim_Paid"],
      default: "Active_In_Transit",
    },
  },
  { timestamps: true }
);

transitTakafulCoverSchema.index({ buyer: 1, status: 1 });

module.exports =
  mongoose.models.TransitTakafulCover ||
  mongoose.model("TransitTakafulCover", transitTakafulCoverSchema);
