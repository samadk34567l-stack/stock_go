const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const BonusCartonScheme = require("../models/BonusCartonScheme");
const handleError = require("../utils/handleError");

exports.attachBonusCartonScheme = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const { buyCartonsQty = 10, freeBonusCartonsQty = 1, extraCashRebatePKR = 0 } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const buyQty = Math.max(2, Number(buyCartonsQty));
    const freeQty = Math.max(1, Number(freeBonusCartonsQty));
    const rebatePKR = Math.max(0, Number(extraCashRebatePKR));
    const schemeTitle = `${buyQty} Carton Khareedein + ${freeQty} Carton Mufat Payein${rebatePKR > 0 ? ` + PKR ${rebatePKR} Dukan Kiraya Bonus` : ""}`;

    const scheme = await BonusCartonScheme.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: req.user._id,
        schemeTitle,
        buyCartonsQty: buyQty,
        freeBonusCartonsQty: freeQty,
        extraCashRebatePKR: rebatePKR,
        isActive: true,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🎁 Mandi Trade Scheme Active: '${schemeTitle}' lot par lag gayi! Ab dukandar khud bhaag kar aayenge.`,
      scheme,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getActiveMandiSchemesFeed = async (req, res) => {
  try {
    const schemes = await BonusCartonScheme.find({ isActive: true })
      .populate("listing", "title category stockType totalCartons availableCartons askingClearancePrice urgencyBadge")
      .populate("seller", "city area shopCategory ratingAverage")
      .sort({ freeBonusCartonsQty: -1, createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      count: schemes.length,
      activeMandiSchemes: schemes,
    });
  } catch (error) {
    handleError(res, error);
  }
};

