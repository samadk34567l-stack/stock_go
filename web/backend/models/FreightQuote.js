const mongoose = require("mongoose");

const freightQuoteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", default: null },
    fromCity: { type: String, required: true, trim: true },
    toCity: { type: String, required: true, trim: true },
    cartons: { type: Number, required: true, min: 1 },
    weightKg: { type: Number, default: 0, min: 0 },
    vehicleType: { type: String, trim: true, default: "Suzuki" },
    distanceKm: { type: Number, default: 0, min: 0 },
    estimatedCostPKR: { type: Number, required: true, min: 0 },
    loaderCostPKR: { type: Number, default: 0, min: 0 },
    totalCostPKR: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true, default: "Estimate only; final fare transport wale se confirm karein." },
  },
  { timestamps: true }
);

freightQuoteSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.models.FreightQuote || mongoose.model("FreightQuote", freightQuoteSchema);
