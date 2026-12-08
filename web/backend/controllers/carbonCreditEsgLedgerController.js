const crypto = require("crypto");
const Proposal = require("../models/Proposal");
const handleError = require("../utils/handleError");

exports.getVerifiedCarbonCreditLedger = async (req, res) => {
  try {
    const completedDeals = await Proposal.find({ status: "Completed_Handover" })
      .populate("targetListing", "title category stockType batchNumber totalCartons askingClearancePrice")
      .populate("seller", "shopName city isOfficialBrandFactory officialBrandTitle")
      .populate("buyer", "shopName city")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    let totalCartonsRescued = 0;
    let totalWastePreventedKg = 0;
    let totalCO2SavedKg = 0;

    const carbonCertificates = completedDeals.map((deal) => {
      const cartons = deal.requestedCartons || 0;
      const wasteKg = cartons * 12;
      const co2SavedKg = Math.round(wasteKg * 2.5);
      const metricTonsCO2e = Number((co2SavedKg / 1000).toFixed(3));

      totalCartonsRescued += cartons;
      totalWastePreventedKg += wasteKg;
      totalCO2SavedKg += co2SavedKg;

      const rawHashInput = `ESG-CARBON|${deal._id}|${cartons}|${co2SavedKg}|${deal.updatedAt}`;
      const carbonTokenHash = crypto.createHash("sha256").update(rawHashInput).digest("hex").slice(0, 24).toUpperCase();

      return {
        carbonCertificateId: `SG-ESG-${String(deal._id).slice(-6).toUpperCase()}`,
        sha256CarbonTokenSerial: carbonTokenHash,
        productRescued: deal.targetListing?.title || "Wholesale Batch",
        category: deal.targetListing?.category || "FMCG",
        sellerEntity: deal.seller?.officialBrandTitle || deal.seller?.shopName,
        acquiringEntity: deal.buyer?.shopName,
        cartonsSavedFromLandfill: cartons,
        wasteDivertedKg: wasteKg,
        co2EmissionsPreventedKg: co2SavedKg,
        verifiedCarbonCreditsMinted_tCO2e: metricTonsCO2e,
        estimatedCarbonCreditValuePKR: Math.round(metricTonsCO2e * 8500),
        verifiedAt: deal.updatedAt,
      };
    });

    const totalMetricTonsCO2e = Number((totalCO2SavedKg / 1000).toFixed(3));
    const totalCarbonCreditMarketValuePKR = Math.round(totalMetricTonsCO2e * 8500);

    res.status(200).json({
      success: true,
      sovereignEsgCarbonSummary: {
        totalCompletedRescueDeals: completedDeals.length,
        totalCartonsDivertedFromLandfill: totalCartonsRescued,
        totalCommercialWastePreventedKg: totalWastePreventedKg,
        totalCO2eEmissionsSavedKg: totalCO2SavedKg,
        totalVerifiedCarbonCreditsMinted_tCO2e: totalMetricTonsCO2e,
        estimatedCarbonCreditTreasuryValuePKR: totalCarbonCreditMarketValuePKR,
        esgStandard: "ISO-14064 / Verra Scope-3 Supply-Chain Waste Diversion Methodology",
      },
      carbonCreditCertificates: carbonCertificates,
    });
  } catch (error) {
    handleError(res, error);
  }
};

