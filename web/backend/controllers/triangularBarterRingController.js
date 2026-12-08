const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.findTriangularBarterRings = async (req, res) => {
  try {
    const { id } = req.params || {};
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }

    const lotA = await Listing.findOne({ _id: id, seller: req.user._id })
      .populate("seller", "city area shopCategory")
      .lean();

    if (!lotA) {
      return res.status(404).json({ success: false, message: "Aap ki yeh lot nahi mili!" });
    }

    const pool = await Listing.find({
      _id: { $ne: lotA._id },
      seller: { $ne: req.user._id },
      status: "Active",
      acceptsBarter: true,
      availableCartons: { $gt: 0 },
    })
      .populate("seller", "city area shopCategory ratingAverage")
      .limit(30)
      .lean();

    const triangularRings = [];

    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        const lotB = pool[i];
        const lotC = pool[j];

        if (String(lotB.seller?._id) === String(lotC.seller?._id)) continue;

        const maxVal = Math.max(lotA.askingClearancePrice, lotB.askingClearancePrice, lotC.askingClearancePrice);
        const minVal = Math.min(lotA.askingClearancePrice, lotB.askingClearancePrice, lotC.askingClearancePrice);

        if (minVal / maxVal < 0.45) continue;

        const similarityScore = Math.round((minVal / maxVal) * 100);

        triangularRings.push({
          ringConfidenceScore: `${similarityScore}%`,
          circularFlowDescription: `You (${lotA.category}) ➔ Shop B (${lotB.category}) ➔ Shop C (${lotC.category}) ➔ Back to You`,
          leg1_YouGiveToShopB: {
            listingId: lotA._id,
            title: lotA.title,
            category: lotA.category,
            valuationPKR: lotA.askingClearancePrice,
          },
          leg2_ShopBGivesToShopC: {
            listingId: lotB._id,
            title: lotB.title,
            category: lotB.category,
            valuationPKR: lotB.askingClearancePrice,
            maskedShopB: `Verified ${lotB.category} Trader • ${lotB.seller?.area}, ${lotB.seller?.city}`,
          },
          leg3_ShopCGivesToYou: {
            listingId: lotC._id,
            title: lotC.title,
            category: lotC.category,
            valuationPKR: lotC.askingClearancePrice,
            maskedShopC: `Verified ${lotC.category} Trader • ${lotC.seller?.area}, ${lotC.seller?.city}`,
          },
          yourNetCashSettlementPKR: lotA.askingClearancePrice - lotC.askingClearancePrice,
        });

        if (triangularRings.length >= 8) break;
      }
      if (triangularRings.length >= 8) break;
    }

    res.status(200).json({
      success: true,
      message: "3-Way Triangular Barter Graph Finder (Multi-Shop Circular Liquidity)",
      ringsCount: triangularRings.length,
      triangularRings,
    });
  } catch (error) {
    handleError(res, error);
  }
};

