const mongoose = require("mongoose");

const mandiZimanatVouchSchema = new mongoose.Schema(
  {
    voucherShop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    endorsedShop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    bazaarName: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    yearsKnownInMandi: {
      type: Number,
      default: 3,
      min: 1,
    },
    zimanatNote: {
      type: String,
      default: "Pakki Mandi Party - Verified Local Shopkeeper",
      trim: true,
    },
  },
  { timestamps: true }
);

mandiZimanatVouchSchema.index({ endorsedShop: 1, createdAt: -1 });
mandiZimanatVouchSchema.index({ voucherShop: 1, endorsedShop: 1 }, { unique: true });

module.exports =
  mongoose.models.MandiZimanatVouch ||
  mongoose.model("MandiZimanatVouch", mandiZimanatVouchSchema);

