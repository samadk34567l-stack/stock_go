const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  inspector: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  photoChecked: { type: Boolean, default: false },
  expiryChecked: { type: Boolean, default: false },
  conditionChecked: { type: Boolean, default: false },
  quantityChecked: { type: Boolean, default: false },
  observedCartons: { type: Number, min: 0 },
  observedExpiryDate: { type: Date },
  observedCondition: { type: String, trim: true, default: "" },
  notes: { type: String, trim: true, default: "" },
  result: { type: String, enum: ["Verified", "Needs_Review", "Rejected"], required: true },
  badge: { type: String, trim: true, default: "" },
}, { timestamps: true });
schema.index({ listing: 1, createdAt: -1 });
module.exports = mongoose.models.InspectionReport || mongoose.model("InspectionReport", schema);
