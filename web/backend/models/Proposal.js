const mongoose = require("mongoose");

const proposalSchema = new mongoose.Schema(
  {
    targetListing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    proposalType: { type: String, enum: ["Cash_Bid", "Barter_Swap"], required: true },
    isAutoSniperBid: { type: Boolean, default: false },
    paymentSettlementMode: {
      type: String,
      enum: ["Spot_Cash_Or_Barter", "Murabaha_14Day_Credit"],
      default: "Spot_Cash_Or_Barter",
    },
    murabahaServiceFeePKR: { type: Number, default: 0, min: 0 },
    murabahaDueDate: { type: Date, default: null },
    murabahaRepaid: { type: Boolean, default: false },
    requestedCartons: { type: Number, required: true, min: 1 },
    offeredCashAmount: { type: Number, default: 0, min: 0 },
    sellerCounterCashAmount: { type: Number, default: null },
    barterOfferedListing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", default: null },
    barterCalculatedDiffCash: { type: Number, default: 0 },
    cashPaymentMode: { type: String, enum: ["Cash_In_Person_After_Inspection", "Barter_In_Person_After_Inspection"], default: "Cash_In_Person_After_Inspection" },
    buyerInspectedAt: { type: Date, default: null },
    cashPaidInPersonAt: { type: Date, default: null },
    commissionCollectedAt: { type: Date, default: null },
    sellerCommissionPKR: { type: Number, default: 0, min: 0 },
    buyerCommissionPKR: { type: Number, default: 0, min: 0 },
    platformCommissionTotal: { type: Number, default: 0, min: 0 },
    isSellerFeePaid: { type: Boolean, default: false },
    isBuyerFeePaid: { type: Boolean, default: false },
    contactsUnlocked: { type: Boolean, default: false },
    gatePassCode: { type: String, trim: true },
    gatePassExpiresAt: { type: Date },
    buyerHandoverOTP: { type: String, trim: true },
    sellerBarterOTP: { type: String, trim: true },
    defectProofImage: { type: String },
    rejectionReason: { type: String, trim: true },
    buyerRatingGiven: { type: Number, default: null, min: 1, max: 5 },
    sellerRatingGiven: { type: Number, default: null, min: 1, max: 5 },
    reviewNote: { type: String, trim: true },
    chatMessages: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        senderRole: { type: String, enum: ["Buyer", "Seller"], required: true },
        messageText: { type: String, default: "" },
        audioVoiceNoteUrl: { type: String, default: null },
        wasMaskedByAntiBypass: { type: Boolean, default: false },
        sentAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: [
        "Pending_Seller_Review",
        "Countered_By_Seller",
        "Accepted_Awaiting_Fee",
        "GatePass_Active_48h",
        "Completed_Handover",
        "Rejected_On_Spot",
        "Cancelled_Expired",
      ],
      default: "Pending_Seller_Review",
    },
  },
  { timestamps: true }
);

proposalSchema.index({ seller: 1, status: 1, createdAt: -1 });
proposalSchema.index({ buyer: 1, status: 1, createdAt: -1 });
proposalSchema.index({ targetListing: 1, buyer: 1, status: 1 });
proposalSchema.index({ status: 1, gatePassExpiresAt: 1 });

module.exports = mongoose.models.Proposal || mongoose.model("Proposal", proposalSchema);
