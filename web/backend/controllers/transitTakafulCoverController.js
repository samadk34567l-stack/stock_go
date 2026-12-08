const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const TransitTakafulCover = require("../models/TransitTakafulCover");
const handleError = require("../utils/handleError");

exports.activateTransitTakafulCover = async (req, res) => {
  try {
    const proposalId = req.params?.proposalId || req.body?.proposalId;
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ success: false, message: "Deal / Proposal nahi mila!" });

    const cargoValue = Math.max(10000, proposal.offeredCashAmount || 50000);
    const takafulFeePKR = Math.max(150, Math.round(cargoValue * 0.0075));
    const serial = `TKF-SG-${String(proposal._id).slice(-6).toUpperCase()}`;

    const policy = await TransitTakafulCover.findOneAndUpdate(
      { proposal: proposal._id },
      {
        proposal: proposal._id,
        buyer: proposal.buyer,
        seller: proposal.seller,
        insuredCargoValuePKR: cargoValue,
        takafulFeePKR,
        policySerialNumber: serial,
        status: "Active_In_Transit",
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🛡️ Maal-Hifazat Transit Takaful (#${serial}) Active! Sirf PKR ${takafulFeePKR} (0.75%) mein PKR ${cargoValue} ke maal ko raste ki barish, chori aur damage se tahaffuz mil gaya.`,
      takafulPolicy: policy,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getProposalTakafulStatus = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    const policy = await TransitTakafulCover.findOne({ proposal: proposalId }).lean();
    res.status(200).json({ success: true, isInsured: Boolean(policy), takafulPolicy: policy || null });
  } catch (error) {
    handleError(res, error);
  }
};
