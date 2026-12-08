const Listing = require("../models/Listing");
const User = require("../models/User");
const Proposal = require("../models/Proposal");
const handleError = require("../utils/handleError");

exports.executeBrandBatchRecall = async (req, res) => {
  try {
    const { batchNumber, buyBackPercentageOfOriginal } = req.body || {};

    if (!batchNumber || String(batchNumber).trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Recall ya Buy-Back chalane ke liye batchNumber dena zaroori hai!",
      });
    }

    const buyBackPct = Number(buyBackPercentageOfOriginal || 80);
    if (!Number.isFinite(buyBackPct) || buyBackPct < 50 || buyBackPct > 100) {
      return res.status(400).json({
        success: false,
        message: "buyBackPercentageOfOriginal 50% se 100% ke darmiyan hona chahiye!",
      });
    }

    const safeBatch = String(batchNumber).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matchingLots = await Listing.find({
      batchNumber: { $regex: new RegExp(`^${safeBatch}$`, "i") },
      status: "Active",
      seller: { $ne: req.user._id },
      availableCartons: { $gt: 0 },
    });

    const recallProposals = [];
    for (const lot of matchingLots) {
      const offerCash = Math.max(
        lot.minFairBidFloor,
        Math.round(lot.originalWholesaleValue * (buyBackPct / 100))
      );

      const prop = await Proposal.create({
        targetListing: lot._id,
        seller: lot.seller,
        buyer: req.user._id,
        proposalType: "Cash_Bid",
        requestedCartons: lot.availableCartons,
        offeredCashAmount: offerCash,
        status: "Pending_Seller_Review",
      });

      const msg = `🏢 Official Batch Buy-Back / Recall Notice: Batch #${lot.batchNumber} ke liye aap ko PKR ${offerCash} (${buyBackPct}% of wholesale value) ki Direct Instant Cash Buy-Back Offer bheji gayi hai!`;
      await User.findByIdAndUpdate(lot.seller, {
        $push: {
          hotDropAlerts: {
            $each: [{ listingId: lot._id, title: lot.title, category: lot.category, newPrice: offerCash, message: msg, createdAt: new Date() }],
            $slice: -25,
          },
        },
      });

      recallProposals.push(prop);
    }

    res.status(200).json({
      success: true,
      message: `Batch #${batchNumber} Recall complete! Market mein maujood ${recallProposals.length} lots ko instant Buy-Back Cash Offers aur Alerts bhej diye gaye.`,
      matchedLotsCount: recallProposals.length,
      recallProposals,
    });
  } catch (error) {
    handleError(res, error);
  }
};
