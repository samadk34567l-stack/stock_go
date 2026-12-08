const mongoose = require("mongoose");

const smartAlertSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, trim: true, default: "Smart Alert" },
    category: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    area: { type: String, trim: true, default: "" },
    keyword: { type: String, trim: true, default: "" },
    maxPricePKR: { type: Number, default: null, min: 0 },
    minDiscountPercent: { type: Number, default: 0, min: 0, max: 95 },
    isActive: { type: Boolean, default: true },
    lastMatchedAt: { type: Date, default: null },
    matchedCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

smartAlertSchema.index({ user: 1, isActive: 1, createdAt: -1 });
smartAlertSchema.index({ isActive: 1, category: 1, city: 1 });

module.exports = mongoose.models.SmartAlert || mongoose.model("SmartAlert", smartAlertSchema);
