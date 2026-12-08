const mongoose = require("mongoose");

const shopFollowSchema = new mongoose.Schema(
  {
    follower: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

shopFollowSchema.index({ follower: 1, shop: 1 }, { unique: true });
shopFollowSchema.index({ shop: 1, createdAt: -1 });

module.exports = mongoose.models.ShopFollow || mongoose.model("ShopFollow", shopFollowSchema);
