const mongoose = require("mongoose");

const sampleTrialOrderSchema = new mongoose.Schema(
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
    sampleCartonsQty: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    sampleCostPKR: {
      type: Number,
      required: true,
      min: 1,
    },
    bulkLotHoldExpiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["Sample_Ordered_24h_Hold", "Converted_To_Full_Bulk_Deal", "Expired"],
      default: "Sample_Ordered_24h_Hold",
    },
  },
  { timestamps: true }
);

sampleTrialOrderSchema.index({ listing: 1, buyer: 1, status: 1 });

module.exports =
  mongoose.models.SampleTrialOrder ||
  mongoose.model("SampleTrialOrder", sampleTrialOrderSchema);

