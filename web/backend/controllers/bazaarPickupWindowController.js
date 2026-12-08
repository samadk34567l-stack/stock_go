const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const BazaarPickupWindow = require("../models/BazaarPickupWindow");
const handleError = require("../utils/handleError");

exports.configureBazaarPickupWindow = async (req, res) => {
  try {
    const proposalId = req.params?.proposalId || req.body?.proposalId;
    const {
      bazaarZone = "Jodia_Bazaar_Karachi",
      allowedPickupSlot = "Morning_Suzuki_7AM_To_11AM",
      requiresHathThelaToMainRoad = true,
      mazdoorThelaPerCartonPKR = 20,
    } = req.body || {};

    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ success: false, message: "Gate-Pass / Proposal nahi mila!" });

    const ratePerCarton = requiresHathThelaToMainRoad ? Math.max(0, Number(mazdoorThelaPerCartonPKR)) : 0;
    const totalEstimatedMazdooriPKR = ratePerCarton * (proposal.requestedCartons || 1);

    const scheduleDoc = await BazaarPickupWindow.findOneAndUpdate(
      { proposal: proposal._id },
      {
        proposal: proposal._id,
        seller: proposal.seller,
        bazaarZone,
        allowedPickupSlot,
        requiresHathThelaToMainRoad: Boolean(requiresHathThelaToMainRoad),
        mazdoorThelaPerCartonPKR: ratePerCarton,
        totalEstimatedMazdooriPKR,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🚛 Tang-Gali Bazaar Pickup Schedule (${bazaarZone} | Slot: ${allowedPickupSlot} | Thela/Mazdoori: PKR ${totalEstimatedMazdooriPKR}) Gate-Pass par set ho gaya!`,
      pickupWindow: scheduleDoc,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getBazaarPickupWindow = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    const pickupWindow = await BazaarPickupWindow.findOne({ proposal: proposalId }).lean();
    res.status(200).json({ success: true, pickupWindow: pickupWindow || null });
  } catch (error) {
    handleError(res, error);
  }
};
