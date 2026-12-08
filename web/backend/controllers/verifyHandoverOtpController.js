const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const { emitToRoom } = require("../config/socket");
const handleError = require("../utils/handleError");
const { calculateCommissionPreview, calculateProportionalPricing } = require("../utils/proposalHelpers");

const truthy = (value) => value === true || value === "true" || value === "yes" || value === 1;

exports.verifyHandoverOTP = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    const { buyerOtp, sellerBarterOtp, buyerInspectedGoods, cashPaidInPerson, barterExchangeConfirmed } = req.body || {};

    if (!mongoose.isValidObjectId(proposalId)) {
      return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ success: false, message: "Proposal nahi mila!" });

    if (String(proposal.seller) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Handover complete karne ke liye Seller ko OTP verify karna hota hai!" });
    }
    if (proposal.status !== "GatePass_Active_48h") {
      return res.status(400).json({ success: false, message: `Yeh Gate-Pass active nahi hai (Current status: ${proposal.status})!` });
    }
    if (new Date() > new Date(proposal.gatePassExpiresAt)) {
      return res.status(400).json({ success: false, message: "48-Hour Gate-Pass ka waqt khatam (Expire) ho chuka hai!" });
    }
    if (!truthy(buyerInspectedGoods)) {
      return res.status(400).json({ success: false, message: "Pehle buyer ka maal dekhna confirm karein: buyerInspectedGoods true bhejein!" });
    }
    if (proposal.proposalType === "Cash_Bid" && !truthy(cashPaidInPerson)) {
      return res.status(400).json({ success: false, message: "Seller ko product ke paisay web se nahi milenge. Buyer ne seller ke paas cash payment kar di hai to cashPaidInPerson true bhejein!" });
    }
    if (proposal.proposalType === "Barter_Swap" && !truthy(barterExchangeConfirmed)) {
      return res.status(400).json({ success: false, message: "Barter exchange confirm karein: barterExchangeConfirmed true bhejein!" });
    }
    if (!buyerOtp || String(buyerOtp).trim() !== proposal.buyerHandoverOTP) {
      return res.status(400).json({ success: false, message: "Ghalat Buyer OTP! Buyer ke dashboard par likha hua 4-digit Secret OTP darj karein." });
    }
    if (
      proposal.proposalType === "Barter_Swap" &&
      (!sellerBarterOtp || String(sellerBarterOtp).trim() !== proposal.sellerBarterOTP)
    ) {
      return res.status(400).json({ success: false, message: "Barter Dual-OTP Verification: Dono dukanon ke OTP (buyerOtp aur sellerBarterOtp) sahi hona zaroori hain!" });
    }

    const [seller, buyer, targetListing, buyerListing] = await Promise.all([
      User.findById(proposal.seller),
      User.findById(proposal.buyer),
      Listing.findById(proposal.targetListing),
      proposal.barterOfferedListing ? Listing.findById(proposal.barterOfferedListing) : null,
    ]);
    if (!seller || !buyer || !targetListing || targetListing.availableCartons < proposal.requestedCartons) {
      return res.status(400).json({ success: false, message: "Listing mein cartons kam hain ya deal party nahi mili!" });
    }

    let dealBaseValue = proposal.sellerCounterCashAmount || proposal.offeredCashAmount;
    if (proposal.proposalType === "Barter_Swap") {
      const targetPricing = calculateProportionalPricing(targetListing, proposal.requestedCartons);
      dealBaseValue = Math.max(targetPricing.proportionalAskingPrice, buyerListing ? buyerListing.askingClearancePrice : 0);
    }
    const feeInfo = calculateCommissionPreview(dealBaseValue, seller, buyer);

    if (!proposal.isSellerFeePaid && seller.walletBalance < feeInfo.sellerFee) {
      return res.status(400).json({ success: false, message: `Seller ke Wallet mein 1% commission (PKR ${feeInfo.sellerFee}) ke liye balance kam hai. Product cash buyer ne seller ko spot par diya hai, wallet se sirf commission katega.` });
    }
    if (!proposal.isBuyerFeePaid && buyer.walletBalance < feeInfo.buyerFee) {
      return res.status(400).json({ success: false, message: `Buyer ke Wallet mein 1% commission (PKR ${feeInfo.buyerFee}) ke liye balance kam hai. Product cash seller ko spot par diya gaya hai, wallet se sirf commission katega.` });
    }

    if (!proposal.isSellerFeePaid && feeInfo.sellerFee > 0) {
      seller.walletBalance -= feeInfo.sellerFee;
      await Transaction.create({ user: seller._id, relatedProposal: proposal._id, type: "Deal_Unlock_Fee", amount: -feeInfo.sellerFee, paymentMethod: "Wallet_Internal", status: "Approved_Completed" });
    }
    if (!proposal.isBuyerFeePaid && feeInfo.buyerFee > 0) {
      buyer.walletBalance -= feeInfo.buyerFee;
      await Transaction.create({ user: buyer._id, relatedProposal: proposal._id, type: "Deal_Unlock_Fee", amount: -feeInfo.buyerFee, paymentMethod: "Wallet_Internal", status: "Approved_Completed" });
    }
    await Promise.all([seller.save(), buyer.save()]);

    targetListing.availableCartons -= proposal.requestedCartons;
    targetListing.status = targetListing.availableCartons === 0 ? "Sold_Out" : "Active";
    await targetListing.save();

    if (proposal.proposalType === "Barter_Swap" && proposal.barterOfferedListing) {
      await Listing.findByIdAndUpdate(proposal.barterOfferedListing, { availableCartons: 0, status: "Sold_Out" });
    }

    proposal.buyerInspectedAt = new Date();
    proposal.cashPaidInPersonAt = proposal.proposalType === "Cash_Bid" ? new Date() : proposal.cashPaidInPersonAt;
    proposal.sellerCommissionPKR = feeInfo.sellerFee;
    proposal.buyerCommissionPKR = feeInfo.buyerFee;
    proposal.platformCommissionTotal = feeInfo.platformCommissionTotal;
    proposal.isSellerFeePaid = true;
    proposal.isBuyerFeePaid = true;
    proposal.commissionCollectedAt = new Date();
    proposal.status = "Completed_Handover";
    await proposal.save();

    const [updatedSeller, updatedBuyer] = await Promise.all([
      User.findByIdAndUpdate(proposal.seller, { $inc: { completedDealsCount: 1 } }, { returnDocument: "after" }),
      User.findByIdAndUpdate(proposal.buyer, { $inc: { completedDealsCount: 1 } }, { returnDocument: "after" }),
    ]);

    const liveEventPayload = { proposalId: proposal._id, status: "Completed_Handover" };
    emitToRoom(`proposal:${proposal._id}`, "gatepass_handover_completed", liveEventPayload);
    emitToRoom(`user:${proposal.buyer}`, "gatepass_handover_completed", liveEventPayload);
    emitToRoom(`user:${proposal.seller}`, "gatepass_handover_completed", liveEventPayload);

    res.status(200).json({
      success: true,
      message: "Deal complete ho gayi. Buyer ne maal dekh kar seller ko cash payment spot par ki, aur wallet se sirf 1% seller aur 1% buyer commission kata.",
      commissionSettlement: feeInfo,
      inventoryUpdate: { remainingCartonsInLot: targetListing.availableCartons, listingStatus: targetListing.status },
      loyaltyProgress: {
        sellerCompletedDeals: updatedSeller.completedDealsCount,
        buyerCompletedDeals: updatedBuyer.completedDealsCount,
      },
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};
