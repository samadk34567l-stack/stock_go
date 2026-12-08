const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  photoUrl: { type: String, trim: true, default: "" },
  barcodeCode: { type: String, trim: true, default: "" },
  suggestedTitle: { type: String, trim: true, default: "" },
  suggestedCategory: { type: String, trim: true, default: "Grocery_FMCG" },
  suggestedStockType: { type: String, trim: true, default: "Dead_Stock" },
  suggestedCondition: { type: String, trim: true, default: "Grade_A_Sealed" },
  draftText: { type: String, trim: true, default: "" },
  status: { type: String, enum: ["Draft", "Used", "Discarded"], default: "Draft" },
}, { timestamps: true });
schema.index({ seller: 1, createdAt: -1 });
module.exports = mongoose.models.PhotoListingDraft || mongoose.model("PhotoListingDraft", schema);
