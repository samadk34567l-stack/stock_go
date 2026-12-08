const mongoose = require("mongoose");

const drapAndHalalBadgeSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      unique: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    complianceAuthority: {
      type: String,
      enum: ["DRAP_Pakistan_Medical", "PSQCA_Halal_Food_Authority", "Original_Distributor_Invoice"],
      required: true,
    },
    registrationOrInvoiceNumber: {
      type: String,
      required: true,
      trim: true,
    },
    manufacturerOrDistributorName: {
      type: String,
      required: true,
      trim: true,
    },
    invoiceOrCertificatePhotoUrl: {
      type: String,
      required: true,
    },
    isVerifiedGenuineBadge: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

drapAndHalalBadgeSchema.index({ listing: 1, isVerifiedGenuineBadge: 1 });

module.exports = mongoose.models.DrapAndHalalBadge || mongoose.model("DrapAndHalalBadge", drapAndHalalBadgeSchema);

