const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const GodamSafaiPallet = require("../models/GodamSafaiPallet");
const handleError = require("../utils/handleError");

exports.createGodamSafaiMixedPallet = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const { palletTitle, manifestItems = [], flatGodamSafaiPricePKR } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const normalizedItems = Array.isArray(manifestItems) && manifestItems.length > 0
      ? manifestItems.map((it) => ({
          itemName: String(it.itemName || "Mixed Wholesale Item").trim(),
          cartonsCount: Math.max(1, Number(it.cartonsCount || 5)),
          estimatedRetailValuePKR: Math.max(100, Number(it.estimatedRetailValuePKR || 10000)),
        }))
      : [{ itemName: listing.title, cartonsCount: listing.totalCartons, estimatedRetailValuePKR: listing.originalWholesaleValue }];

    const totalMixedCartons = normalizedItems.reduce((s, i) => s + i.cartonsCount, 0);
    const combinedOriginalValuePKR = normalizedItems.reduce((s, i) => s + i.estimatedRetailValuePKR, 0);
    const flatPrice = flatGodamSafaiPricePKR ? Number(flatGodamSafaiPricePKR) : listing.askingClearancePrice;

    const pallet = await GodamSafaiPallet.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: req.user._id,
        palletTitle: palletTitle ? String(palletTitle).trim() : `Godam Safai Mixed Bundle - ${listing.title}`,
        totalMixedCartons,
        manifestItems: normalizedItems,
        combinedOriginalValuePKR,
        flatGodamSafaiPricePKR: flatPrice,
        city: req.user.city,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `📦 Godam Safai Mixed Pallet (${totalMixedCartons} cartons | Flat Rate: PKR ${flatPrice}) publish ho gayi!`,
      pallet,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getGodamSafaiPalletsFeed = async (req, res) => {
  try {
    const pallets = await GodamSafaiPallet.find()
      .populate("listing", "title category status availableCartons urgencyBadge")
      .populate("seller", "city area shopCategory ratingAverage")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, count: pallets.length, godamSafaiPallets: pallets });
  } catch (error) {
    handleError(res, error);
  }
};
