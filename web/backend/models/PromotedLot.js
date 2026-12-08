const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  days: { type: Number, required: true, min: 1, max: 30 },
  rank: { type: Number, default: 1, min: 1 },
  startsAt: { type: Date, default: Date.now },
  endsAt: { type: Date, required: true },
  status: { type: String, enum: ["Active", "Expired", "Cancelled"], default: "Active" },
}, { timestamps: true });
schema.index({ status: 1, endsAt: 1 });
module.exports = mongoose.models.PromotedLot || mongoose.model("PromotedLot", schema);
