const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const MandiParchaPoster = require("../models/MandiParchaPoster");
const handleError = require("../utils/handleError");

exports.generateWhatsAppMandiParcha = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findById(listingId).populate("seller", "city area shopCategory ratingAverage");
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });

    const discountPct = Math.max(
      5,
      Math.round(((listing.originalWholesaleValue - listing.askingClearancePrice) / listing.originalWholesaleValue) * 100)
    );
    const perCartonRate = Math.round(listing.askingClearancePrice / Math.max(1, listing.totalCartons));
    const stockgoLotCode = `SG-LOT-${String(listing._id).slice(-6).toUpperCase()}`;
    const headlineBannerText = `🔥 ${discountPct}% OFF MANDI DHAMAKA • ${listing.title} (${listing.availableCartons} Cartons)`;
    const whatsappReadyMessageText = [
      `📢 *STOCKGO MANDI BACHAT PARCHA*`,
      `📦 *Maal:* ${listing.title} (${listing.conditionGrade})`,
      `🏷️ *StockGo Rate:* PKR ${perCartonRate}/Carton (Total Lot: PKR ${listing.askingClearancePrice} — ${discountPct}% Off!)`,
      `📍 *Mandi Location:* Verified ${listing.seller?.shopCategory || listing.category} Godam • ${listing.seller?.area || "Mandi"}, ${listing.seller?.city || "Pakistan"}`,
      `🔐 *Lot Code:* ${stockgoLotCode} (Anti-Bypass Protected — StockGo App par Code search kar ke Boli ya Barter lagayein!)`,
    ].join("\n");

    const parcha = await MandiParchaPoster.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: listing.seller?._id || req.user?._id,
        stockgoLotCode,
        headlineBannerText,
        whatsappReadyMessageText,
        discountHighlightPercent: discountPct,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(200).json({
      success: true,
      message: "📲 1-Click WhatsApp Mandi Rate-Parcha tayyar hai! Bina phone number leak kiye Mandi Groups mein share karein.",
      parchaPoster: parcha,
    });
  } catch (error) {
    handleError(res, error);
  }
};
