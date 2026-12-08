const mongoose = require("mongoose");

const lotReelSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    mediaUrl: { type: String, required: true, trim: true },
    mediaType: { type: String, enum: ["photo", "video"], default: "photo" },
    caption: { type: String, trim: true, default: "" },
    isStory: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
    viewsCount: { type: Number, default: 0, min: 0 },
    likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

lotReelSchema.index({ isStory: 1, expiresAt: 1, createdAt: -1 });
lotReelSchema.index({ listing: 1, createdAt: -1 });

module.exports = mongoose.models.LotReel || mongoose.model("LotReel", lotReelSchema);
