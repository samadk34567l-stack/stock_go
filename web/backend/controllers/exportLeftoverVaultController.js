const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const ExportLeftoverLot = require("../models/ExportLeftoverLot");
const handleError = require("../utils/handleError");

exports.tagExportLeftoverFactoryLot = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const {
      industrialZone = "Karachi_SITE_Area",
      surplusClassification = "Fresh_Export_Overrun_A_Grade",
      sizeAssortmentRatio = "S:2, M:4, L:4, XL:2 per Dozen",
      fabricGsmOrMaterialSpec = "100% Export Combed Cotton",
    } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const exportLot = await ExportLeftoverLot.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        factorySeller: req.user._id,
        industrialZone,
        surplusClassification,
        sizeAssortmentRatio: String(sizeAssortmentRatio).trim(),
        fabricGsmOrMaterialSpec: String(fabricGsmOrMaterialSpec).trim(),
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🏭 Export-Leftover Factory Vault (${industrialZone} - ${surplusClassification}) mein lot shamil ho gayi!`,
      exportLeftoverLot: exportLot,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getExportLeftoverLotsFeed = async (req, res) => {
  try {
    const lots = await ExportLeftoverLot.find()
      .populate("listing", "title category totalCartons availableCartons askingClearancePrice")
      .populate("factorySeller", "city area shopCategory ratingAverage")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, count: lots.length, exportLeftoverLots: lots });
  } catch (error) {
    handleError(res, error);
  }
};
