const mongoose = require("mongoose");

const liveSellingSessionSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    streamUrl: { type: String, trim: true, default: "" },
    startsAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["Scheduled", "Live", "Ended"], default: "Scheduled" },
    viewers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

liveSellingSessionSchema.index({ status: 1, startsAt: 1 });
liveSellingSessionSchema.index({ seller: 1, createdAt: -1 });

module.exports = mongoose.models.LiveSellingSession || mongoose.model("LiveSellingSession", liveSellingSessionSchema);
