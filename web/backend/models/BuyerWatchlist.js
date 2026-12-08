const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  targetName: { type: String, required: true, trim: true },
  listType: { type: String, enum: ["Trusted", "Watch", "Blocked"], default: "Watch" },
  reason: { type: String, trim: true, default: "" },
}, { timestamps: true });
schema.index({ owner: 1, listType: 1 });
module.exports = mongoose.models.BuyerWatchlist || mongoose.model("BuyerWatchlist", schema);
