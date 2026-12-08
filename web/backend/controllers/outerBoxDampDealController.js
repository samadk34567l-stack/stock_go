const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const OuterBoxDampDeal = require("../models/OuterBoxDampDeal");
const handleError = require("../utils/handleError");

exports.registerOuterBoxDampFlashDeal = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const {
      innerProductPackagingType = "Sealed_Plastic_Bottles_Jars",
      outerCartonCondition = "Outer Master Box Soft Due To Humidity - 100% Safe Inside Units",
      emergencyEvacuationHours = 24,
    } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const dampDeal = await OuterBoxDampDeal.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: req.user._id,
        innerProductPackagingType,
        outerCartonCondition: String(outerCartonCondition).trim(),
        innerUnits100PercentIntact: true,
        emergencyEvacuationHours: Math.min(72, Math.max(6, Number(emergencyEvacuationHours))),
        city: req.user.city,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🌧️ 24-Hour Basement/Monsoon Flash Sale Active! (Bahar ka Master Carton naram magar andar ke ${innerProductPackagingType} 100% Sealed & Safe).`,
      dampDeal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getOuterBoxDampFlashFeed = async (req, res) => {
  try {
    const deals = await OuterBoxDampDeal.find()
      .populate("listing", "title category totalCartons availableCartons askingClearancePrice")
      .populate("seller", "city area shopCategory ratingAverage")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, count: deals.length, outerBoxDampDeals: deals });
  } catch (error) {
    handleError(res, error);
  }
};
