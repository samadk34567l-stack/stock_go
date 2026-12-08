const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const PartialPickupTrip = require("../models/PartialPickupTrip");
const handleError = require("../utils/handleError");

exports.recordPartialCartonPickupTrip = async (req, res) => {
  try {
    const proposalId = req.params?.proposalId || req.body?.proposalId;
    const { cartonsPickedInThisTrip, vehicleNote } = req.body || {};

    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const cartonsPicked = Number(cartonsPickedInThisTrip);
    if (!Number.isFinite(cartonsPicked) || cartonsPicked < 1) {
      return res.status(400).json({ success: false, message: "cartonsPickedInThisTrip kam az kam 1 hona chahiye!" });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal || !["GatePass_Active_48h", "Completed_Handover"].includes(proposal.status)) {
      return res.status(400).json({ success: false, message: "Partial Pickup sirf active Gate-Pass par record ho sakta hai!" });
    }

    const existingTrips = await PartialPickupTrip.find({ proposal: proposal._id }).sort({ tripNumber: 1 });
    const alreadyPicked = existingTrips.reduce((sum, t) => sum + t.cartonsPickedInThisTrip, 0);
    const remainingBeforeThisTrip = proposal.requestedCartons - alreadyPicked;

    if (cartonsPicked > remainingBeforeThisTrip) {
      return res.status(400).json({
        success: false,
        message: `Sirf ${remainingBeforeThisTrip} cartons uthana baqi hain (Aap ne ${cartonsPicked} likhe hain)!`,
      });
    }

    const cumulativePicked = alreadyPicked + cartonsPicked;
    const remainingAfter = proposal.requestedCartons - cumulativePicked;

    const tripDoc = await PartialPickupTrip.create({
      proposal: proposal._id,
      seller: proposal.seller,
      buyer: proposal.buyer,
      tripNumber: existingTrips.length + 1,
      cartonsPickedInThisTrip: cartonsPicked,
      cumulativeCartonsPicked: cumulativePicked,
      remainingCartonsToPick: remainingAfter,
      vehicleNote: vehicleNote ? String(vehicleNote).trim() : "Local Suzuki / Rickshaw",
    });

    res.status(201).json({
      success: true,
      message: `🧾 Kist-Waar Pickup Trip #${tripDoc.tripNumber} darj ho gayi! (${cartonsPicked} cartons utha liye gaye | Baqi: ${remainingAfter} cartons).`,
      tripRecord: tripDoc,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getGatePassPickupTrips = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    const trips = await PartialPickupTrip.find({ proposal: proposalId }).sort({ tripNumber: 1 }).lean();
    res.status(200).json({
      success: true,
      totalTripsCount: trips.length,
      trips,
    });
  } catch (error) {
    handleError(res, error);
  }
};
