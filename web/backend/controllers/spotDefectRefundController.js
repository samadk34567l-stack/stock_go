const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");

exports.reportSpotDefectAndRefund = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    const { defectProofImage, rejectionReason } = req.body || {};

    if (!mongoose.isValidObjectId(proposalId)) {
      return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    }
    if (!defectProofImage || String(defectProofImage).trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Spot Reject karne ke liye kharab maal ki Live Photo (defectProofImage) upload karna lazmi hai!",
      });
    }
    if (!rejectionReason || String(rejectionReason).trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Maal reject karne ki wajah (rejectionReason) likhna zaroori hai!",
      });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ success: false, message: "Proposal nahi mila!" });

    if (String(proposal.buyer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Sirf Buyer hi spot inspection par kharab maal report kar sakta hai!",
      });
    }
    if (proposal.status !== "GatePass_Active_48h") {
      return res.status(400).json({
        success: false,
        message: `Spot rejection sirf active Gate-Pass par ho sakti hai (Current status: ${proposal.status})!`,
      });
    }

    const buyerFeeTx = await Transaction.findOne({
      user: proposal.buyer,
      relatedProposal: proposal._id,
      type: "Deal_Unlock_Fee",
    });

    let refundedAmount = 0;
    if (buyerFeeTx) {
      refundedAmount = Math.abs(buyerFeeTx.amount);
      await User.findByIdAndUpdate(proposal.buyer, { $inc: { walletBalance: refundedAmount } });
      await Transaction.create({
        user: proposal.buyer,
        relatedProposal: proposal._id,
        type: "Refund_Defective_Deal",
        amount: refundedAmount,
        paymentMethod: "Wallet_Internal",
        status: "Approved_Completed",
      });
    } else {
      await User.findByIdAndUpdate(proposal.buyer, { hasFreeDealPass: true });
    }

    const seller = await User.findById(proposal.seller);
    if (seller) {
      seller.fraudStrikes = (seller.fraudStrikes || 0) + 1;
      if (seller.fraudStrikes >= 3) {
        seller.isBanned = true;
        await Listing.updateMany({ seller: seller._id, status: "Active" }, { status: "Expired_Hidden" });
      }
      await seller.save();
    }

    proposal.defectProofImage = String(defectProofImage).trim();
    proposal.rejectionReason = String(rejectionReason).trim();
    proposal.status = "Rejected_On_Spot";
    await proposal.save();

    res.status(200).json({
      success: true,
      message:
        refundedAmount > 0
          ? `Spot Rejection darj ho gayi! Aap ke PKR ${refundedAmount} Wallet mein refund kar diye gaye hain aur Seller ko Fraud Strike #${seller?.fraudStrikes || 1} lag gayi.`
          : `Spot Rejection darj ho gayi! Aap ka 1st Free Deal Pass wapas bahaal kar diya gaya hai aur Seller ko Fraud Strike #${seller?.fraudStrikes || 1} lag gayi.`,
      refundedAmountPKR: refundedAmount,
      sellerFraudStrikeCount: seller?.fraudStrikes || 0,
      sellerAutoBanned: Boolean(seller?.isBanned),
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

