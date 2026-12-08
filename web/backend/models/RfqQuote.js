const mongoose = require("mongoose");

const rfqQuoteSchema = new mongoose.Schema(
  {
    demand: { type: mongoose.Schema.Types.ObjectId, ref: "WantedDemand", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    quotePricePKR: { type: Number, required: true, min: 1 },
    cartons: { type: Number, required: true, min: 1 },
    message: { type: String, trim: true, default: "" },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", default: null },
    status: { type: String, enum: ["Pending", "Accepted", "Rejected"], default: "Pending" },
  },
  { timestamps: true }
);

rfqQuoteSchema.index({ demand: 1, status: 1, quotePricePKR: 1 });
rfqQuoteSchema.index({ seller: 1, createdAt: -1 });

module.exports = mongoose.models.RfqQuote || mongoose.model("RfqQuote", rfqQuoteSchema);
