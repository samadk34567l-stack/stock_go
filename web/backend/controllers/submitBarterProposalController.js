const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const {
  calculateProportionalPricing,
  calculateBarterDifference,
  calculateCommissionPreview,
} = require("../utils/proposalHelpers");
const { evaluateStockUrgency } = require("../utils/listingHelpers");
const { createNotification } = require("../utils/engagement");

exports.submitBarterProposal = async (req, res) => {
  try {
    const { targetListingId, barterOfferedListingId, requestedCartons } = req.body || {};
    if (!targetListingId || !barterOfferedListingId) {
      return res.status(400).json({
        success: false,
        message: "targetListingId aur barterOfferedListingId dono dena zaroori hain!",
      });
    }

    const [targetListing, buyerListing] = await Promise.all([
      Listing.findById(targetListingId),
      Listing.findById(barterOfferedListingId),
    ]);

    if (!targetListing || targetListing.status !== "Active" || targetListing.availableCartons <= 0) {
      return res.status(404).json({ success: false, message: "Target lot active nahi hai!" });
    }
    if (!targetListing.acceptsBarter) {
      return res.status(400).json({ success: false, message: "Yeh Seller Barter Swap accept nahi karta!" });
    }
    if (String(targetListing.seller) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Aap apni hi lot ke sath Barter nahi kar sakte!" });
    }
    if (!buyerListing || String(buyerListing.seller) !== String(req.user._id) || buyerListing.status !== "Active" || buyerListing.availableCartons <= 0) {
      return res.status(400).json({
        success: false,
        message: "Barter mein dene ke liye aap ki apni Active lot hona zaroori hai!",
      });
    }

    const targetUrgency = evaluateStockUrgency(targetListing.stockType, targetListing.expiryDate);
    if (!targetUrgency.isAllowed) {
      return res.status(400).json({ success: false, message: targetUrgency.reason });
    }
    const buyerUrgency = evaluateStockUrgency(buyerListing.stockType, buyerListing.expiryDate);
    if (!buyerUrgency.isAllowed) {
      return res.status(400).json({ success: false, message: buyerUrgency.reason });
    }

    const targetSeller = await User.findById(targetListing.seller);
    if (!targetSeller) {
      return res.status(404).json({ success: false, message: "Target lot ka Seller nahi mila!" });
    }
    if (targetListing.category === "Medical" && !req.user.hasDrugLicense && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Pharma Lock: Medicine lene ke liye aap ke paas Verified Drug License hona zaroori hai!",
      });
    }
    if (buyerListing.category === "Medical" && !targetSeller.hasDrugLicense && targetSeller.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Pharma Lock: Saamne wale dukandar ke paas Drug License nahi hai!",
      });
    }

    const cartons = requestedCartons === undefined || requestedCartons === null || requestedCartons === ""
      ? targetListing.availableCartons
      : Number(requestedCartons);
    if (!Number.isInteger(cartons) || cartons < 1) {
      return res.status(400).json({ success: false, message: "requestedCartons kam az kam 1 poora number hona chahiye!" });
    }
    if (!targetListing.allowPartialLot && cartons !== targetListing.availableCartons) {
      return res.status(400).json({
        success: false,
        message: `Target lot par Partial Sale band hai. Poore ${targetListing.availableCartons} cartons lene honge!`,
      });
    }
    if (targetListing.allowPartialLot && (cartons < targetListing.minOrderCartons || cartons > targetListing.availableCartons)) {
      return res.status(400).json({
        success: false,
        message: `MOQ Rule: Cartons ${targetListing.minOrderCartons} se ${targetListing.availableCartons} ke darmiyan hone chahiye!`,
      });
    }

    const existingPending = await Proposal.findOne({
      targetListing: targetListing._id,
      buyer: req.user._id,
      status: { $in: ["Pending_Seller_Review", "Countered_By_Seller"] },
    });
    if (existingPending) {
      return res.status(400).json({ success: false, message: "Is lot par aap ki ek offer pehle se Seller ke paas pending hai!" });
    }

    const targetPricing = calculateProportionalPricing(targetListing, cartons);
    const barterMath = calculateBarterDifference(targetPricing.proportionalAskingPrice, buyerListing.askingClearancePrice);
    const dealBaseValue = Math.max(targetPricing.proportionalAskingPrice, buyerListing.askingClearancePrice);
    const feePreview = calculateCommissionPreview(dealBaseValue, targetSeller, req.user);

    const proposal = await Proposal.create({
      targetListing: targetListing._id,
      seller: targetListing.seller,
      buyer: req.user._id,
      proposalType: "Barter_Swap",
      requestedCartons: cartons,
      offeredCashAmount: 0,
      barterOfferedListing: buyerListing._id,
      barterCalculatedDiffCash: barterMath.barterCalculatedDiffCash,
      platformCommissionTotal: feePreview.platformCommissionTotal,
      status: "Pending_Seller_Review",
    });

    await createNotification({ recipient: targetListing.seller, alertType: "Bid_Received", title: "New barter offer mili", message: `${req.user.shopName} ne ${targetListing.title} ke liye barter offer bheji.`, category: targetListing.category, relatedListing: targetListing._id, relatedProposal: proposal._id });

    res.status(201).json({
      success: true,
      message: "Smart Barter Swap Proposal Seller ko bhej diya gaya hai!",
      barterBreakdown: barterMath,
      feePreview,
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};
