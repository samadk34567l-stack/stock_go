const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.getPrintableGatePass = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    if (!mongoose.isValidObjectId(proposalId)) {
      return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    }
    const proposal = await Proposal.findById(proposalId)
      .populate("targetListing", "title category stockType conditionGrade batchNumber expiryDate totalCartons askingClearancePrice liveBatchImages")
      .populate("barterOfferedListing", "title category stockType conditionGrade batchNumber expiryDate totalCartons askingClearancePrice liveBatchImages")
      .populate("seller", "ownerName shopName phone city area fullAddress completedDealsCount")
      .populate("buyer", "ownerName shopName phone city area fullAddress completedDealsCount")
      .lean();

    if (!proposal) return res.status(404).json({ success: false, message: "Gate-Pass / Proposal nahi mila!" });

    const isSeller = String(proposal.seller?._id) === String(req.user._id);
    const isBuyer = String(proposal.buyer?._id) === String(req.user._id);
    if (!isSeller && !isBuyer && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Yeh Gate-Pass sirf Buyer ya Seller dekh sakte hain!" });
    }
    if (!proposal.contactsUnlocked) {
      return res.status(403).json({ success: false, message: "Gate-Pass dekhne ke liye pehle deal accept aur visit gate-pass zaroori hai. Product cash buyer seller ke paas ja kar dega; wallet se sirf 1% seller aur 1% buyer commission handover par katega." });
    }

    const hoursRemaining = Math.max(0, Math.round(((new Date(proposal.gatePassExpiresAt) - new Date()) / 3600000) * 10) / 10);

    res.status(200).json({
      success: true,
      printableGatePass: {
        gatePassCode: proposal.gatePassCode,
        status: proposal.status,
        issuedAt: proposal.updatedAt,
        expiresAt: proposal.gatePassExpiresAt,
        hoursRemaining,
        pickupMode: "Ex-Shop Buyer Self-Pickup (48-Hour Inspection Window)",
        dealSummary: {
          proposalType: proposal.proposalType,
          requestedCartons: proposal.requestedCartons,
          cashPayableOnSpotPKR: proposal.proposalType === "Cash_Bid" ? proposal.offeredCashAmount : proposal.barterCalculatedDiffCash,
          platformCommissionPaidPKR: proposal.platformCommissionTotal,
        },
        targetStockLot: proposal.targetListing,
        barterSwapStockLot: proposal.barterOfferedListing,
        sellerDetails: {
          shopName: proposal.seller.shopName, ownerName: proposal.seller.ownerName, phone: proposal.seller.phone,
          exactPickupAddress: `${proposal.seller.fullAddress}, ${proposal.seller.area}, ${proposal.seller.city}`,
        },
        buyerDetails: {
          shopName: proposal.buyer.shopName, ownerName: proposal.buyer.ownerName, phone: proposal.buyer.phone,
          exactShopAddress: `${proposal.buyer.fullAddress}, ${proposal.buyer.area}, ${proposal.buyer.city}`,
        },
        yourSecretOTP: isBuyer
          ? { role: "Buyer", codeToGiveSellerAfterInspection: proposal.buyerHandoverOTP }
          : isSeller
          ? { role: "Seller", codeToGiveBuyerForBarterLot: proposal.sellerBarterOTP }
          : { buyerHandoverOTP: proposal.buyerHandoverOTP, sellerBarterOTP: proposal.sellerBarterOTP },
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.expireOverdueGatePasses = async (req, res) => {
  try {
    const expiredProposals = await Proposal.find({
      status: "GatePass_Active_48h",
      gatePassExpiresAt: { $lt: new Date() },
    });

    for (const prop of expiredProposals) {
      prop.status = "Cancelled_Expired";
      prop.rejectionReason = "48-Hour Gate-Pass pickup window expired";
      await prop.save();
      await Listing.updateOne(
        { _id: prop.targetListing, status: "Locked_In_Deal", availableCartons: { $gt: 0 } },
        { status: "Active" }
      );
    }

    res.status(200).json({
      success: true,
      message: `${expiredProposals.length} overdue Gate-Passes auto-cancel ho gaye.`,
      expiredCount: expiredProposals.length,
    });
  } catch (error) {
    handleError(res, error);
  }
};
