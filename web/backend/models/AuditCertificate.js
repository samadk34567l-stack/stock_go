const mongoose = require("mongoose");

const auditCertificateSchema = new mongoose.Schema(
  {
    proposal: { type: mongoose.Schema.Types.ObjectId, ref: "Proposal", required: true, unique: true, immutable: true },
    targetListing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true, immutable: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    taxCertificateSerial: { type: String, required: true, unique: true, immutable: true },
    carbonCertificateSerial: { type: String, required: true, unique: true, immutable: true },
    sha256SignatureHash: { type: String, required: true, immutable: true },
    productTitle: { type: String, required: true, immutable: true },
    category: { type: String, required: true, immutable: true },
    batchNumber: { type: String, required: true, immutable: true },
    cartonsLiquidated: { type: Number, required: true, immutable: true },
    originalBookValuePKR: { type: Number, required: true, immutable: true },
    realizedRecoveryValuePKR: { type: Number, required: true, immutable: true },
    verifiedTaxWriteOffLossPKR: { type: Number, required: true, immutable: true },
    wasteDivertedKg: { type: Number, required: true, immutable: true },
    co2EmissionsSavedKg: { type: Number, required: true, immutable: true },
    carbonCreditsMinted_tCO2e: { type: Number, required: true, immutable: true },
  },
  { timestamps: true }
);

auditCertificateSchema.index({ seller: 1, createdAt: -1 });
auditCertificateSchema.index({ buyer: 1, createdAt: -1 });

module.exports = mongoose.models.AuditCertificate || mongoose.model("AuditCertificate", auditCertificateSchema);
