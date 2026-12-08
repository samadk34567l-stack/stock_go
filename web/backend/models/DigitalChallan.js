const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  proposal: { type: mongoose.Schema.Types.ObjectId, ref: "Proposal", required: true },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  challanNumber: { type: String, required: true, unique: true, trim: true },
  cartons: { type: Number, required: true, min: 1 },
  cashAmountPKR: { type: Number, default: 0, min: 0 },
  sellerCommissionPKR: { type: Number, default: 0, min: 0 },
  buyerCommissionPKR: { type: Number, default: 0, min: 0 },
  paymentNote: { type: String, trim: true, default: "Cash in person after inspection" },
  printableText: { type: String, trim: true, default: "" },
}, { timestamps: true });
schema.index({ seller: 1, createdAt: -1 });
schema.index({ buyer: 1, createdAt: -1 });
module.exports = mongoose.models.DigitalChallan || mongoose.model("DigitalChallan", schema);
