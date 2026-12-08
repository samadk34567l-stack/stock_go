const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  branchName: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  area: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, default: "" },
  phone: { type: String, trim: true, default: "" },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
schema.index({ owner: 1, branchName: 1 });
module.exports = mongoose.models.ShopBranch || mongoose.model("ShopBranch", schema);
