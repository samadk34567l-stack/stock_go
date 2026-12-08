const crypto = require("crypto");
const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const AuditCertificate = require("../models/AuditCertificate");
const handleError = require("../utils/handleError");

exports.getLiquidationTaxCertificate = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const proposal = await Proposal.findById(proposalId)
      .populate("targetListing", "title category stockType conditionGrade batchNumber expiryDate totalCartons originalWholesaleValue askingClearancePrice")
      .populate("seller", "ownerName shopName phone email city area fullAddress")
      .populate("buyer", "ownerName shopName city area")
      .lean();

    if (!proposal) return res.status(404).json({ success: false, message: "Deal / Proposal nahi mila!" });
    if (proposal.status !== "Completed_Handover") {
      return res.status(400).json({ success: false, message: "Official Liquidation Tax Certificate sirf Completed_Handover deals ke liye jari hota hai!" });
    }

    const isSeller = String(proposal.seller?._id) === String(req.user._id);
    const isBuyer = String(proposal.buyer?._id) === String(req.user._id);
    if (!isSeller && !isBuyer && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Yeh Tax Write-Off Certificate sirf Seller, Buyer ya Admin download kar sakta hai!" });
    }

    const listing = proposal.targetListing || {};
    const totalLotCartons = listing.totalCartons || proposal.requestedCartons || 1;
    const proportionalOriginalValuePKR = Math.round(((listing.originalWholesaleValue || 0) / totalLotCartons) * proposal.requestedCartons);
    const realizedRecoveryValuePKR = proposal.proposalType === "Cash_Bid"
      ? proposal.offeredCashAmount || 0
      : Math.round(((listing.askingClearancePrice || 0) / totalLotCartons) * proposal.requestedCartons);

    const verifiedCapitalLossWriteOffPKR = Math.max(0, proportionalOriginalValuePKR - realizedRecoveryValuePKR);
    const writeOffPercentage = proportionalOriginalValuePKR > 0 ? Math.round((verifiedCapitalLossWriteOffPKR / proportionalOriginalValuePKR) * 100) : 0;

    const rawAuditPayload = `${proposal._id}|${proposal.seller?._id}|${listing.batchNumber}|${proportionalOriginalValuePKR}|${realizedRecoveryValuePKR}|${proposal.updatedAt}`;
    const verificationHash = crypto.createHash("sha256").update(rawAuditPayload).digest("hex").toUpperCase();
    const taxSerial = `CERT-TAX-${String(proposal._id).slice(-8).toUpperCase()}`;
    const carbonSerial = `SG-ESG-${String(proposal._id).slice(-8).toUpperCase()}`;
    const wasteKg = (proposal.requestedCartons || 0) * 12;
    const co2Kg = Math.round(wasteKg * 2.5);

    await AuditCertificate.findOneAndUpdate(
      { proposal: proposal._id },
      {
        $setOnInsert: {
          proposal: proposal._id, targetListing: listing._id, seller: proposal.seller?._id, buyer: proposal.buyer?._id,
          taxCertificateSerial: taxSerial, carbonCertificateSerial: carbonSerial, sha256SignatureHash: verificationHash,
          productTitle: listing.title || "Batch", category: listing.category || "Grocery_FMCG",
          batchNumber: listing.batchNumber || "BATCH", cartonsLiquidated: proposal.requestedCartons || 1,
          originalBookValuePKR: proportionalOriginalValuePKR, realizedRecoveryValuePKR,
          verifiedTaxWriteOffLossPKR: verifiedCapitalLossWriteOffPKR, wasteDivertedKg: wasteKg,
          co2EmissionsSavedKg: co2Kg, carbonCreditsMinted_tCO2e: Number((co2Kg / 1000).toFixed(3)),
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(200).json({
      success: true,
      liquidationAuditCertificate: {
        certificateSerialNumber: taxSerial,
        issuedBy: "StockGo B2B Dead-Stock & Near-Expiry Exchange (Compliance & Audit Division)",
        handoverCompletedAt: proposal.updatedAt,
        sha256VerificationSignature: verificationHash,
        sellerCorporateDetails: { shopName: proposal.seller?.shopName, ownerName: proposal.seller?.ownerName, location: `${proposal.seller?.fullAddress}, ${proposal.seller?.area}, ${proposal.seller?.city}` },
        acquiringCounterparty: { shopName: proposal.buyer?.shopName, city: proposal.buyer?.city, settlementMode: proposal.proposalType },
        liquidatedInventoryLot: { productTitle: listing.title, category: listing.category, stockClassification: listing.stockType, conditionGrade: listing.conditionGrade, batchNumber: listing.batchNumber, expiryDate: listing.expiryDate, cartonsLiquidated: proposal.requestedCartons },
        financialWriteOffSummary: {
          proportionalOriginalWholesaleBookValuePKR: proportionalOriginalValuePKR,
          realizedClearanceRecoveryValuePKR: realizedRecoveryValuePKR,
          platformFeeDeductedPKR: proposal.platformCommissionTotal || 0,
          verifiedNetInventoryLossWriteOffPKR: verifiedCapitalLossWriteOffPKR,
          capitalWriteOffPercentage: `${writeOffPercentage}%`,
          taxComplianceNote: "Cryptographically signed B2B distressed/near-expiry inventory liquidation certificate.",
        },
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};
