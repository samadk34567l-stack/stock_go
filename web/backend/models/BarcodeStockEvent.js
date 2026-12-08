const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  barcodeCode: { type: String, required: true, trim: true },
  movementType: { type: String, enum: ["Stock_In", "Stock_Out", "Count_Check"], required: true },
  cartons: { type: Number, required: true, min: 1 },
  beforeCartons: { type: Number, required: true, min: 0 },
  afterCartons: { type: Number, required: true, min: 0 },
  branchName: { type: String, trim: true, default: "" },
  notes: { type: String, trim: true, default: "" },
}, { timestamps: true });
schema.index({ seller: 1, createdAt: -1 });
module.exports = mongoose.models.BarcodeStockEvent || mongoose.model("BarcodeStockEvent", schema);
