const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const MandiParchaPoster = require("../models/MandiParchaPoster");
const handleError = require("../utils/handleError");

exports.scanQrGatePassOrBatchBarcode = async (req, res) => {
  try {
    const rawCode = req.params?.code || req.body?.scannedCode;
    if (!rawCode || String(rawCode).trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Mobile Camera Scanner se scannedCode (Gate-Pass QR ya Batch Barcode) bhejna zaroori hai!",
      });
    }

    const code = String(rawCode).trim();
    const safeRegex = new RegExp(`^${code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

    if (code.toUpperCase().startsWith("SG-GP-") || code.toUpperCase().startsWith("SG-TEST-")) {
      const proposal = await Proposal.findOne({ gatePassCode: safeRegex })
        .populate("targetListing", "title category batchNumber totalCartons askingClearancePrice")
        .populate("buyer", "shopName ownerName city area phone")
        .populate("seller", "shopName ownerName city area phone")
        .lean();

      if (!proposal) {
        return res.status(404).json({ success: false, message: `Gate-Pass QR Code (${code}) nahi mila!` });
      }

      return res.status(200).json({
        success: true,
        scanType: "GatePass_Handover_QR",
        message: `📷 Gate-Pass QR Verified (#${proposal.gatePassCode})! Ab 4-Digit Handover OTP verify karein.`,
        proposal,
      });
    }

    if (code.toUpperCase().startsWith("SG-LOT-")) {
      const parcha = await MandiParchaPoster.findOne({ stockgoLotCode: safeRegex })
        .populate("listing")
        .lean();

      if (parcha && parcha.listing) {
        return res.status(200).json({
          success: true,
          scanType: "WhatsApp_Mandi_Parcha_Code",
          message: `📷 Mandi Parcha Code (${code}) mil gaya!`,
          listing: parcha.listing,
        });
      }
    }

    const batchLots = await Listing.find({ batchNumber: safeRegex, status: "Active" })
      .select("title category stockType conditionGrade batchNumber expiryDate totalCartons availableCartons askingClearancePrice urgencyBadge")
      .limit(10)
      .lean();

    res.status(200).json({
      success: true,
      scanType: "Product_Batch_Barcode",
      matchedCount: batchLots.length,
      message: batchLots.length > 0
        ? `📷 Barcode / Batch #${code} ki ${batchLots.length} active lots mil gayin!`
        : `Is Barcode / Batch (#${code}) ki koi active lot is waqt mojood nahi.`,
      listings: batchLots,
    });
  } catch (error) {
    handleError(res, error);
  }
};
