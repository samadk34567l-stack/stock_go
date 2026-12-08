const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const SpotChhootSettlement = require("../models/SpotChhootSettlement");
const handleError = require("../utils/handleError");

exports.requestSpotDamageChhoot = async (req, res) => {
  try {
    const proposalId = req.params?.proposalId || req.body?.proposalId;
    const { damagedCartonsCount, requestedChhootPKR, damageProofPhotoUrl } = req.body || {};

    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const proposal = await Proposal.findById(proposalId);
    if (!proposal || proposal.status !== "GatePass_Active_48h") {
      return res.status(400).json({ success: false, message: "On-Spot Chhoot sirf active 48h Gate-Pass par mangi ja sakti hai!" });
    }

    const damaged = Math.max(1, Number(damagedCartonsCount || 1));
    const chhootPKR = Math.max(100, Number(requestedChhootPKR || 1000));
    const originalCash = proposal.offeredCashAmount || 10000;
    const finalSettledDealPKR = Math.max(0, originalCash - chhootPKR);

    const chhootDoc = await SpotChhootSettlement.findOneAndUpdate(
      { proposal: proposal._id },
      {
        proposal: proposal._id,
        seller: proposal.seller,
        buyer: proposal.buyer,
        damagedCartonsCount: damaged,
        damageProofPhotoUrl: damageProofPhotoUrl || "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        requestedChhootPKR: chhootPKR,
        finalSettledDealPKR,
        status: "Pending_Seller_Approval",
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `⚖️ Mandi Panchayat Chhoot Request: ${damaged} kharab cartons par PKR ${chhootPKR} chhoot ki darkhwast Seller ko bhej di gayi! Dobara bhejne ki zaroorat nahi.`,
      chhootSettlement: chhootDoc,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.approveSpotDamageChhoot = async (req, res) => {
  try {
    const proposalId = req.params?.proposalId || req.body?.proposalId;
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const [proposal, chhootDoc] = await Promise.all([
      Proposal.findById(proposalId),
      SpotChhootSettlement.findOne({ proposal: proposalId }),
    ]);

    if (!proposal || !chhootDoc) return res.status(404).json({ success: false, message: "Chhoot request nahi mili!" });
    if (String(proposal.seller) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Sirf Seller hi Spot Chhoot approve kar sakta hai!" });
    }

    chhootDoc.status = "Approved_Deal_Saved";
    proposal.offeredCashAmount = chhootDoc.finalSettledDealPKR;
    proposal.status = "Completed_Handover";
    await Promise.all([chhootDoc.save(), proposal.save()]);

    res.status(200).json({
      success: true,
      message: `🤝 Mubarak ho! PKR ${chhootDoc.requestedChhootPKR} ki Mandi Chhoot manzoor ho gayi aur deal PKR ${chhootDoc.finalSettledDealPKR} par 100% kamyab (Completed) ho gayi!`,
      chhootSettlement: chhootDoc,
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

