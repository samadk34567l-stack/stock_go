const mongoose = require("mongoose");
const User = require("../models/User");
const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const handleError = require("../utils/handleError");

exports.getDisputedDeals = async (req, res) => {
  try {
    const disputes = await Proposal.find({ status: "Rejected_On_Spot" })
      .populate("targetListing", "title category batchNumber expiryDate askingClearancePrice liveBatchImages")
      .populate("seller", "ownerName shopName phone email city area fraudStrikes isBanned")
      .populate("buyer", "ownerName shopName phone email city area walletBalance")
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: disputes.length,
      disputes,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.resolveDefectDispute = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    const { decision } = req.body || {};

    if (!mongoose.isValidObjectId(proposalId)) {
      return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    }

    if (!["Uphold_Buyer_Claim", "Overturn_False_Claim"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "decision sirf 'Uphold_Buyer_Claim' ya 'Overturn_False_Claim' ho sakta hai!",
      });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal || proposal.status !== "Rejected_On_Spot") {
      return res.status(404).json({
        success: false,
        message: "Yeh disputed proposal nahi mila!",
      });
    }

    if (decision === "Uphold_Buyer_Claim") {
      return res.status(200).json({
        success: true,
        message: "Buyer ki Live Defect Photo sahi sabit hui. Buyer ka refund aur Seller ki Fraud Strike barqarar rahegi.",
        proposal,
      });
    }

    const [seller, buyer, targetListing] = await Promise.all([
      User.findById(proposal.seller),
      User.findById(proposal.buyer),
      Listing.findById(proposal.targetListing),
    ]);

    if (seller) {
      seller.fraudStrikes = Math.max(0, (seller.fraudStrikes || 1) - 1);
      if (seller.fraudStrikes < 3) {
        seller.isBanned = false;
      }
      await seller.save();
    }

    if (buyer) {
      buyer.fraudStrikes = (buyer.fraudStrikes || 0) + 1;
      if (buyer.fraudStrikes >= 3) {
        buyer.isBanned = true;
      }
      await buyer.save();
    }

    if (targetListing && targetListing.availableCartons > 0) {
      targetListing.status = "Active";
      await targetListing.save();
    }

    proposal.status = "Cancelled_Expired";
    proposal.rejectionReason = `${proposal.rejectionReason} [Overturned by Admin: False Defect Claim]`;
    await proposal.save();

    res.status(200).json({
      success: true,
      message: "False Defect Claim sabit hua! Seller ki Fraud Strike hata di gayi, Lot dobara Active ho gayi, aur Buyer ko 1 Fraud Strike lag gayi.",
      sellerFraudStrikes: seller ? seller.fraudStrikes : 0,
      buyerFraudStrikes: buyer ? buyer.fraudStrikes : 0,
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

