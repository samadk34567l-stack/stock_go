const mongoose = require("mongoose");

const bookerCommissionSchema = new mongoose.Schema(
  {
    orderBooker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sellerShop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },
    proposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      default: null,
    },
    mandiArea: {
      type: String,
      required: true,
      trim: true,
    },
    commissionRatePercent: {
      type: Number,
      default: 0.5,
    },
    commissionEarnedPKR: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["Tagged_Active_Lot", "Commission_Paid_To_Wallet"],
      default: "Tagged_Active_Lot",
    },
  },
  { timestamps: true }
);

bookerCommissionSchema.index({ orderBooker: 1, status: 1, createdAt: -1 });
bookerCommissionSchema.index({ listing: 1 }, { unique: true });

module.exports = mongoose.models.BookerCommission || mongoose.model("BookerCommission", bookerCommissionSchema);

