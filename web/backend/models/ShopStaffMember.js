const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  branch: { type: mongoose.Schema.Types.ObjectId, ref: "ShopBranch", default: null },
  staffName: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: "" },
  role: { type: String, enum: ["Manager", "Sales", "Godam", "Accountant", "Viewer"], default: "Sales" },
  canPostLots: { type: Boolean, default: false },
  canManageDeals: { type: Boolean, default: false },
  canViewWallet: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
schema.index({ owner: 1, branch: 1 });
module.exports = mongoose.models.ShopStaffMember || mongoose.model("ShopStaffMember", schema);
