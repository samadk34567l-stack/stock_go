const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    relatedProposal: { type: mongoose.Schema.Types.ObjectId, ref: "Proposal", default: null },
    type: {
      type: String,
      enum: [
        "Wallet_TopUp",
        "Deal_Unlock_Fee",
        "Featured_Boost_Fee",
        "Pro_Subscription_Fee",
        "Refund_Defective_Deal",
        "Murabaha_Credit_Fee",
        "Murabaha_Credit_Repayment",
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["JazzCash_Raast_Receipt", "Stripe_Dummy_Card", "Wallet_Internal"],
      default: "Wallet_Internal",
    },
    receiptProofImage: { type: String },
    status: {
      type: String,
      enum: ["Pending_Admin_Approval", "Approved_Completed", "Rejected"],
      default: "Approved_Completed",
    },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1, createdAt: 1 });
transactionSchema.index({ relatedProposal: 1, user: 1, type: 1 });

module.exports = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);
