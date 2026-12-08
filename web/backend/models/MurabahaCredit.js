const mongoose = require("mongoose");

const murabahaCreditSchema = new mongoose.Schema(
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
    principalAmountPKR: {
      type: Number,
      required: true,
    },
    murabahaServiceFeePKR: {
      type: Number,
      required: true,
    },
    totalPayablePKR: {
      type: Number,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    repaidAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["Active_14Day_Term", "Repaid_Completed", "Overdue_Default"],
      default: "Active_14Day_Term",
    },
  },
  { timestamps: true }
);

murabahaCreditSchema.index({ buyer: 1, status: 1, dueDate: 1 });
murabahaCreditSchema.index({ seller: 1, status: 1 });

module.exports = mongoose.models.MurabahaCredit || mongoose.model("MurabahaCredit", murabahaCreditSchema);

