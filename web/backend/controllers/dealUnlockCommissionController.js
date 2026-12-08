const mongoose = require("mongoose");
const User = require("../models/User");
const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");
const { calculateProportionalPricing, calculateCommissionPreview } = require("../utils/proposalHelpers");

const generateFourDigitOTP = () => String(Math.floor(1000 + Math.random() * 9000));
const generateGatePassCode = () => `SG-GP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

exports.unlockDealAndContacts = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });
    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ success: false, message: "Proposal nahi mila!" });

    const isSeller = String(proposal.seller) === String(req.user._id);
    const isBuyer = String(proposal.buyer) === String(req.user._id);
    if (!isSeller && !isBuyer && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Sirf Buyer ya Seller hi visit gate-pass le sakte hain!" });
    }
    if (proposal.contactsUnlocked && proposal.status === "GatePass_Active_48h") {
      return res.status(400).json({ success: false, message: "Yeh deal pehle hi visit gate-pass par hai!" });
    }
    if (proposal.status !== "Accepted_Awaiting_Fee") {
      return res.status(400).json({ success: false, message: `Visit gate-pass ke liye Seller acceptance zaroori hai (${proposal.status})!` });
    }

    const [seller, buyer, targetListing, buyerListing] = await Promise.all([
      User.findById(proposal.seller), User.findById(proposal.buyer), Listing.findById(proposal.targetListing),
      proposal.barterOfferedListing ? Listing.findById(proposal.barterOfferedListing) : null,
    ]);
    if (!seller || !buyer || !targetListing) return res.status(404).json({ success: false, message: "Deal ki party ya listing mojood nahi hai!" });

    let dealBaseValue = proposal.sellerCounterCashAmount || proposal.offeredCashAmount;
    if (proposal.proposalType === "Barter_Swap") {
      const targetPricing = calculateProportionalPricing(targetListing, proposal.requestedCartons);
      dealBaseValue = Math.max(targetPricing.proportionalAskingPrice, buyerListing ? buyerListing.askingClearancePrice : 0);
    }

    const feeInfo = calculateCommissionPreview(dealBaseValue, seller, buyer);
    Object.assign(proposal, {
      cashPaymentMode: proposal.proposalType === "Barter_Swap" ? "Barter_In_Person_After_Inspection" : "Cash_In_Person_After_Inspection",
      sellerCommissionPKR: feeInfo.sellerFee,
      buyerCommissionPKR: feeInfo.buyerFee,
      platformCommissionTotal: feeInfo.platformCommissionTotal,
      isSellerFeePaid: false,
      isBuyerFeePaid: false,
      contactsUnlocked: true,
      gatePassCode: generateGatePassCode(),
      gatePassExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      buyerHandoverOTP: generateFourDigitOTP(),
      sellerBarterOTP: proposal.proposalType === "Barter_Swap" ? generateFourDigitOTP() : null,
      status: "GatePass_Active_48h",
    });
    await proposal.save();

    res.status(200).json({
      success: true,
      message: "Visit Gate-Pass khul gaya hai. Seller ko product ke paisay web se nahi milenge; buyer seller ke paas ja kar maal dekhe ga, phir cash payment kare ga. Wallet se sirf 1% seller aur 1% buyer commission handover par katega.",
      feeSettlement: {
        ...feeInfo,
        commissionDueAt: "Handover_After_Buyer_Inspection_And_Cash_Payment",
        sellerWalletBalancePKR: seller.walletBalance,
        buyerWalletBalancePKR: buyer.walletBalance,
        sellerWalletEnoughForCommission: seller.walletBalance >= feeInfo.sellerFee,
        buyerWalletEnoughForCommission: buyer.walletBalance >= feeInfo.buyerFee,
      },
      unlockedContacts: {
        seller: { shopName: seller.shopName, ownerName: seller.ownerName, phone: seller.phone, fullAddress: `${seller.fullAddress}, ${seller.area}, ${seller.city}` },
        buyer: { shopName: buyer.shopName, ownerName: buyer.ownerName, phone: buyer.phone, fullAddress: `${buyer.fullAddress}, ${buyer.area}, ${buyer.city}` },
      },
      gatePassSummary: { gatePassCode: proposal.gatePassCode, gatePassExpiresAt: proposal.gatePassExpiresAt, status: proposal.status },
    });
  } catch (error) {
    handleError(res, error);
  }
};
