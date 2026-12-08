const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const { calculateProportionalPricing, calculateCommissionPreview } = require("../utils/proposalHelpers");
const { evaluateStockUrgency } = require("../utils/listingHelpers");
const { createNotification } = require("../utils/engagement");

exports.submitCashBid = async (req, res) => {
  try {
    const { targetListingId, requestedCartons, offeredCashAmount } = req.body || {};
    if (!targetListingId || requestedCartons === undefined || requestedCartons === null || offeredCashAmount === undefined || offeredCashAmount === null) {
      return res.status(400).json({
        success: false,
        message: "targetListingId, requestedCartons, aur offeredCashAmount dena zaroori hai!",
      });
    }

    const cartons = Number(requestedCartons);
    if (!Number.isInteger(cartons) || cartons < 1) {
      return res.status(400).json({ success: false, message: "requestedCartons kam az kam 1 poora number hona chahiye!" });
    }
    const cashBid = Number(offeredCashAmount);
    if (!Number.isFinite(cashBid) || cashBid <= 0) {
      return res.status(400).json({ success: false, message: "offeredCashAmount sahi positive number hona chahiye!" });
    }

    const listing = await Listing.findById(targetListingId);
    if (!listing || listing.status !== "Active" || listing.availableCartons <= 0) {
      return res.status(404).json({ success: false, message: "Yeh lot active nahi hai ya bik chuki hai!" });
    }
    if (String(listing.seller) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Aap apni hi dukan ke maal par boli nahi laga sakte!" });
    }
    if (listing.category === "Medical" && !req.user.hasDrugLicense && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Pharma Lock: Medicine khareedne ke liye Verified Drug License hona zaroori hai!",
      });
    }

    const urgencyCheck = evaluateStockUrgency(listing.stockType, listing.expiryDate);
    if (!urgencyCheck.isAllowed) {
      return res.status(400).json({ success: false, message: urgencyCheck.reason });
    }

    if (!listing.allowPartialLot && cartons !== listing.availableCartons) {
      return res.status(400).json({
        success: false,
        message: `Is lot par Partial Sale band hai. Aap ko poore ${listing.availableCartons} cartons lene honge!`,
      });
    }
    if (listing.allowPartialLot && (cartons < listing.minOrderCartons || cartons > listing.availableCartons)) {
      return res.status(400).json({
        success: false,
        message: `MOQ Rule: Aap kam az kam ${listing.minOrderCartons} aur zyada se zyada ${listing.availableCartons} cartons mang sakte hain!`,
      });
    }

    const pricing = calculateProportionalPricing(listing, cartons);
    if (cashBid < pricing.proportionalFloorPrice) {
      return res.status(400).json({
        success: false,
        message: `inDrive 20% Fair Price Floor Lock: ${cartons} cartons ke liye kam az kam boli PKR ${pricing.proportionalFloorPrice} lag sakti hai!`,
        minAllowedBid: pricing.proportionalFloorPrice,
        askingPriceForCartons: pricing.proportionalAskingPrice,
      });
    }

    const existingPending = await Proposal.findOne({
      targetListing: listing._id,
      buyer: req.user._id,
      status: { $in: ["Pending_Seller_Review", "Countered_By_Seller"] },
    });
    if (existingPending) {
      return res.status(400).json({ success: false, message: "Is lot par aap ki ek offer pehle se Seller ke paas pending hai!" });
    }

    const sellerUser = await User.findById(listing.seller);
    const feePreview = calculateCommissionPreview(cashBid, sellerUser, req.user);
    const proposal = await Proposal.create({
      targetListing: listing._id, seller: listing.seller, buyer: req.user._id,
      proposalType: "Cash_Bid", requestedCartons: cartons, offeredCashAmount: cashBid,
      platformCommissionTotal: feePreview.platformCommissionTotal, status: "Pending_Seller_Review",
    });

    await createNotification({ recipient: listing.seller, alertType: "Bid_Received", title: "New cash bid mili", message: `${req.user.shopName} ne ${listing.title} par PKR ${cashBid} ki bid bheji.`, category: listing.category, relatedListing: listing._id, relatedProposal: proposal._id });

    res.status(201).json({
      success: true,
      message: "Aap ki Cash Bid Seller ko bhej di gayi hai!",
      dealAnalytics: {
        originalRetailValue: pricing.proportionalOriginalValue,
        yourOfferedCash: cashBid,
        estimatedBuyerProfitMargin: pricing.proportionalOriginalValue - cashBid,
        feePreview,
      },
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};
