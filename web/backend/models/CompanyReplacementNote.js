const mongoose = require("mongoose");

const companyReplacementNoteSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      unique: true,
    },
    distributorSeller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    companyBrandName: {
      type: String,
      required: true,
      trim: true,
    },
    unsoldReturnGuaranteePercent: {
      type: Number,
      default: 50,
      min: 10,
      max: 100,
    },
    replacementWindowDays: {
      type: Number,
      default: 30,
      min: 7,
      max: 90,
    },
    creditParchiSerial: {
      type: String,
      required: true,
      unique: true,
    },
    termsSummary: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

companyReplacementNoteSchema.index({ distributorSeller: 1, unsoldReturnGuaranteePercent: -1 });

module.exports =
  mongoose.models.CompanyReplacementNote ||
  mongoose.model("CompanyReplacementNote", companyReplacementNoteSchema);
