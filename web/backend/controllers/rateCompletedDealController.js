const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const ShopRatingReview = require("../models/ShopRatingReview");
const handleError = require("../utils/handleError");

exports.rateCompletedDeal = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    const { stars, reviewNote } = req.body || {};
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const numericStars = Number(stars);
    if (!Number.isFinite(numericStars) || numericStars < 1 || numericStars > 5) {
      return res.status(400).json({ success: false, message: "Rating 1 se 5 stars ke darmiyan honi chahiye!" });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ success: false, message: "Deal / Proposal nahi mila!" });
    if (proposal.status !== "Completed_Handover") {
      return res.status(400).json({ success: false, message: "Sirf Completed_Handover deals par hi rating di ja sakti hai!" });
    }

    const isBuyer = String(proposal.buyer) === String(req.user._id);
    const isSeller = String(proposal.seller) === String(req.user._id);
    if (!isBuyer && !isSeller) {
      return res.status(403).json({ success: false, message: "Sirf is deal ka Buyer ya Seller hi rating de sakta hai!" });
    }

    let targetUserId = null;
    if (isBuyer) {
      if (proposal.buyerRatingGiven !== null && proposal.buyerRatingGiven !== undefined) {
        return res.status(400).json({ success: false, message: "Aap pehle hi is deal par Seller ko rating de chuke hain!" });
      }
      proposal.buyerRatingGiven = numericStars;
      targetUserId = proposal.seller;
    } else {
      if (proposal.sellerRatingGiven !== null && proposal.sellerRatingGiven !== undefined) {
        return res.status(400).json({ success: false, message: "Aap pehle hi is deal par Buyer ko rating de chuke hain!" });
      }
      proposal.sellerRatingGiven = numericStars;
      targetUserId = proposal.buyer;
    }

    const trimmedNote = reviewNote && String(reviewNote).trim() !== "" ? String(reviewNote).trim().slice(0, 300) : "";
    if (trimmedNote) proposal.reviewNote = trimmedNote;
    await proposal.save();

    await ShopRatingReview.findOneAndUpdate(
      { proposal: proposal._id, reviewer: req.user._id },
      { proposal: proposal._id, reviewer: req.user._id, reviewedShop: targetUserId, reviewerRole: isBuyer ? "Buyer" : "Seller", stars: numericStars, reviewNote: trimmedNote },
      { upsert: true, returnDocument: "after" }
    );

    const targetUser = await User.findById(targetUserId);
    let updatedRatingAverage = numericStars;
    let updatedRatingCount = 1;

    if (targetUser) {
      const prevCount = targetUser.ratingCount || 0;
      const prevAvg = targetUser.ratingAverage || 5.0;
      updatedRatingCount = prevCount + 1;
      updatedRatingAverage = Math.round(((prevAvg * prevCount + numericStars) / updatedRatingCount) * 10) / 10;
      targetUser.ratingCount = updatedRatingCount;
      targetUser.ratingAverage = updatedRatingAverage;
      await targetUser.save();
    }

    res.status(200).json({
      success: true,
      message: `Shukriya! Aap ki ${numericStars}-Star rating darj ho gayi hai aur dukandar ka Trust Score update ho gaya!`,
      ratedPartyNewTrustScore: { ratingAverage: updatedRatingAverage, ratingCount: updatedRatingCount },
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};
