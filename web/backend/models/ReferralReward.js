const mongoose = require("mongoose");

const referralRewardSchema = new mongoose.Schema(
  {
    referrer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    referredUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    referralCode: { type: String, required: true, trim: true, uppercase: true },
    referrerPoints: { type: Number, default: 100, min: 0 },
    referredPoints: { type: Number, default: 50, min: 0 },
    status: { type: String, enum: ["Credited", "Pending", "Rejected"], default: "Credited" },
    note: { type: String, trim: true, default: "Referral reward credited" },
  },
  { timestamps: true }
);

referralRewardSchema.index({ referrer: 1, createdAt: -1 });
referralRewardSchema.index({ referredUser: 1 }, { unique: true });

module.exports = mongoose.models.ReferralReward || mongoose.model("ReferralReward", referralRewardSchema);
