const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const SampleTrialOrder = require("../models/SampleTrialOrder");
const handleError = require("../utils/handleError");

exports.orderSampleTrialCarton = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const { sampleCartonsQty = 1 } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }

    const listing = await Listing.findById(listingId);
    if (!listing || listing.status !== "Active" || listing.availableCartons < 2) {
      return res.status(404).json({ success: false, message: "Sample Trial ke liye yeh lot dastiyab nahi hai!" });
    }
    if (String(listing.seller) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Aap apni hi lot ka sample order nahi kar sakte!" });
    }

    const sampleQty = Math.min(3, Math.max(1, Number(sampleCartonsQty)));
    const perCartonPrice = Math.round(listing.askingClearancePrice / Math.max(1, listing.totalCartons));
    const sampleCostPKR = perCartonPrice * sampleQty;
    const holdUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const sampleOrder = await SampleTrialOrder.create({
      listing: listing._id,
      seller: listing.seller,
      buyer: req.user._id,
      sampleCartonsQty: sampleQty,
      sampleCostPKR,
      bulkLotHoldExpiresAt: holdUntil,
      status: "Sample_Ordered_24h_Hold",
    });

    res.status(201).json({
      success: true,
      message: `📦 Dukandar Tasalli Sample Booked: '${listing.title}' ke ${sampleQty} Sample Carton (PKR ${sampleCostPKR}) book ho gaye! Baqi ${listing.availableCartons - sampleQty} cartons aap ke liye 24 ghante tak priority par hold hain.`,
      sampleOrder,
    });
  } catch (error) {
    handleError(res, error);
  }
};

