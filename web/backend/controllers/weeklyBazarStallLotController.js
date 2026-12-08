const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const WeeklyBazarStallLot = require("../models/WeeklyBazarStallLot");
const handleError = require("../utils/handleError");

exports.enrollWeeklyBazarMicroLot = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const {
      targetBazarType = "Jumma_Itwar_Bachat_Bazar",
      microPackPricePKR = 8500,
      loosePiecesCount = 120,
      recommendedStallSalePricePerPiecePKR = 100,
    } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const stallLot = await WeeklyBazarStallLot.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: req.user._id,
        targetBazarType,
        microPackPricePKR: Math.min(50000, Math.max(2000, Number(microPackPricePKR))),
        loosePiecesCount: Math.max(12, Number(loosePiecesCount)),
        recommendedStallSalePricePerPiecePKR: Math.max(10, Number(recommendedStallSalePricePerPiecePKR)),
        city: req.user.city,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🏷️ Jumma/Itwar Bachat Bazar & 100-Rupee Stall Micro-Lot (PKR ${stallLot.microPackPricePKR} for ${stallLot.loosePiecesCount} pieces) live ho gayi!`,
      stallLot,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getWeeklyBazarStallFeed = async (req, res) => {
  try {
    const lots = await WeeklyBazarStallLot.find()
      .populate("listing", "title category status availableCartons")
      .populate("seller", "city area shopCategory ratingAverage")
      .sort({ microPackPricePKR: 1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, count: lots.length, bazarStallMicroLots: lots });
  } catch (error) {
    handleError(res, error);
  }
};
