const mongoose = require("mongoose");

const spotChhootSettlementSchema = new mongoose.Schema(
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
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    damagedCartonsCount: {
      type: Number,
      required: true,
      min: 1,
    },
    damageProofPhotoUrl: {
      type: String,
      required: true,
    },
    requestedChhootPKR: {
      type: Number,
      required: true,
      min: 100,
    },
    finalSettledDealPKR: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Pending_Seller_Approval", "Approved_Deal_Saved", "Declined"],
      default: "Pending_Seller_Approval",
    },
  },
  { timestamps: true }
);

spotChhootSettlementSchema.index({ seller: 1, status: 1 });
spotChhootSettlementSchema.index({ buyer: 1, status: 1 });

module.exports =
  mongoose.models.SpotChhootSettlement ||
  mongoose.model("SpotChhootSettlement", spotChhootSettlementSchema);

