const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  buyerName: { type: String, required: true, trim: true },
  buyerPhone: { type: String, trim: true, default: "" },
  category: { type: String, trim: true, default: "" },
  lastDealAt: { type: Date, default: null },
  repeatDealsCount: { type: Number, default: 0, min: 0 },
  followUpAt: { type: Date, default: null },
  followUpNote: { type: String, trim: true, default: "" },
  status: { type: String, enum: ["Active", "Follow_Up_Due", "Completed", "Cold"], default: "Active" },
}, { timestamps: true });
schema.index({ seller: 1, followUpAt: 1 });
module.exports = mongoose.models.SellerCrmContact || mongoose.model("SellerCrmContact", schema);
