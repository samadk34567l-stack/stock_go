const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiverType: { type: String, enum: ["Charity", "Food_Bank", "Discount_Grocer", "Recycling", "Animal_Feed"], required: true },
  receiverName: { type: String, required: true, trim: true },
  cartons: { type: Number, required: true, min: 1 },
  complianceNote: { type: String, trim: true, default: "Expired stock donate nahi karein; sirf safe near-expiry stock route karein." },
  status: { type: String, enum: ["Requested", "Approved", "Completed", "Rejected"], default: "Requested" },
}, { timestamps: true });
schema.index({ seller: 1, createdAt: -1 });
module.exports = mongoose.models.DonationRoute || mongoose.model("DonationRoute", schema);
