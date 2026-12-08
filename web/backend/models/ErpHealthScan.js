const mongoose = require("mongoose");

const erpHealthScanSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    totalSkusScanned: {
      type: Number,
      required: true,
    },
    redCriticalCount: {
      type: Number,
      default: 0,
    },
    yellowSlowMoverCount: {
      type: Number,
      default: 0,
    },
    greenHealthyCount: {
      type: Number,
      default: 0,
    },
    autoListedRedLotsCount: {
      type: Number,
      default: 0,
    },
    redUrgentItems: [
      {
        title: { type: String },
        category: { type: String },
        cartons: { type: Number },
        daysLeftUntilExpiry: { type: Number },
        wholesaleValuePKR: { type: Number },
        suggestedClearancePricePKR: { type: Number },
      },
    ],
  },
  { timestamps: true }
);

erpHealthScanSchema.index({ shop: 1, createdAt: -1 });

module.exports = mongoose.models.ErpHealthScan || mongoose.model("ErpHealthScan", erpHealthScanSchema);

