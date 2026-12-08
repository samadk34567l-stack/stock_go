const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.configureAutoPriceDecay = async (req, res) => {
  try {
    const { id } = req.params || {};
    const { enabled, floorPricePKR } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }

    const listing = await Listing.findOne({ _id: id, seller: req.user._id });
    if (!listing) {
      return res.status(404).json({ success: false, message: "Aap ki yeh lot nahi mili!" });
    }

    listing.autoPriceDecayEnabled = Boolean(enabled);
    if (floorPricePKR !== undefined && Number(floorPricePKR) > 0) {
      if (Number(floorPricePKR) >= listing.askingClearancePrice) {
        return res.status(400).json({
          success: false,
          message: "Auto-Decay Floor Price aap ki maujooda Asking Price se kam honi chahiye!",
        });
      }
      listing.autoDecayFloorPrice = Number(floorPricePKR);
    } else if (!listing.autoDecayFloorPrice) {
      listing.autoDecayFloorPrice = listing.minFairBidFloor;
    }

    await listing.save();

    res.status(200).json({
      success: true,
      message: listing.autoPriceDecayEnabled
        ? `Smart Auto-Price Decay ON ho gaya! Maal na bikne par price khud-ba-khud aahista aahista kam ho gi (Floor Limit: PKR ${listing.autoDecayFloorPrice}).`
        : "Smart Auto-Price Decay OFF kar diya gaya hai.",
      autoPriceDecay: {
        autoPriceDecayEnabled: listing.autoPriceDecayEnabled,
        autoDecayFloorPrice: listing.autoDecayFloorPrice,
        currentAskingPrice: listing.askingClearancePrice,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

