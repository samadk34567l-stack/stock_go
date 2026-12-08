const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
  proposal: { type: mongoose.Schema.Types.ObjectId, ref: "Proposal", default: null },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  manifestLine: { type: String, required: true, trim: true },
  issueType: { type: String, enum: ["Quantity_Mismatch", "Condition_Mismatch", "Expiry_Mismatch", "Missing_Item", "Damage"], required: true },
  expectedQuantity: { type: Number, min: 0 },
  observedQuantity: { type: Number, min: 0 },
  evidenceImageUrl: { type: String, trim: true, default: "" },
  notes: { type: String, trim: true, default: "" },
  status: { type: String, enum: ["Open", "Seller_Review", "Resolved", "Rejected"], default: "Open" },
  resolutionNote: { type: String, trim: true, default: "" },
}, { timestamps: true });
schema.index({ seller: 1, status: 1, createdAt: -1 });
module.exports = mongoose.models.ManifestClaim || mongoose.model("ManifestClaim", schema);
