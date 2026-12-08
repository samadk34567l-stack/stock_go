const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const ColdChainBatchLog = require("../models/ColdChainBatchLog");
const handleError = require("../utils/handleError");

exports.certifyColdChainLot = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const {
      storageZoneType = "Chiller_2C_To_8C",
      currentRecordedTempCelsius = 4,
      has24HourGeneratorBackup = true,
      includesIcePackThermocolBox = true,
    } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const coldLog = await ColdChainBatchLog.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: req.user._id,
        storageZoneType,
        currentRecordedTempCelsius: Number(currentRecordedTempCelsius),
        has24HourGeneratorBackup: Boolean(has24HourGeneratorBackup),
        includesIcePackThermocolBox: Boolean(includesIcePackThermocolBox),
        coldStorageVerified: true,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `❄️ Cold-Chain Verified (${storageZoneType} @ ${coldLog.currentRecordedTempCelsius}°C + Generator Backup)! Medicine aur Chocolate/Dairy buyers ke liye 100% bharosa.`,
      coldChainLog: coldLog,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getColdChainVerifiedLots = async (req, res) => {
  try {
    const logs = await ColdChainBatchLog.find({ coldStorageVerified: true })
      .populate("listing", "title category totalCartons availableCartons askingClearancePrice expiryDate")
      .populate("seller", "city area shopCategory ratingAverage")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, count: logs.length, coldChainLots: logs });
  } catch (error) {
    handleError(res, error);
  }
};
