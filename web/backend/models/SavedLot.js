const mongoose = require("mongoose");

const savedLotSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
  },
  { timestamps: true }
);

savedLotSchema.index({ user: 1, listing: 1 }, { unique: true });
savedLotSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.models.SavedLot || mongoose.model("SavedLot", savedLotSchema);
